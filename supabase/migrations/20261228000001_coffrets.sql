-- =====================================================================
-- « Le coffret de l’alliance » (/coffret/<code>) : cadeau à ouvrir sur le
-- téléphone, préparé par l’administrateur dans /admin/coffrets pour un client.
--
-- Vie privée : la photo et le vocal sont ceux de clients. Personne ne peut
-- lister les coffrets ni les fichiers ; on n’ouvre un coffret qu’avec son code
-- de 10 caractères (impossible à deviner), par la fonction open_gift_box.
-- Les fichiers sont rangés sous <code>/<nom au hasard>, jamais listables.
-- Peut être recollé sans risque.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('coffrets', 'coffrets', true, 15728640,
   array['image/jpeg','image/png','image/webp',
         'audio/webm','audio/ogg','audio/opus','audio/mp4','audio/mpeg','audio/aac','audio/wav','audio/x-wav','audio/x-m4a','audio/m4a','audio/3gpp','audio/amr','video/webm','video/mp4'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "coffrets liste" on storage.objects;
create policy "coffrets liste" on storage.objects for select using (bucket_id = 'coffrets' and public.has_permission('settings.manage'));
drop policy if exists "coffrets dépôt" on storage.objects;
create policy "coffrets dépôt" on storage.objects for insert to authenticated with check (
  bucket_id = 'coffrets' and public.has_permission('settings.manage')
  and name ~ '^[a-z0-9]{10}/(photo|voix)-[a-z0-9]{12}\.(jpg|png|webp|webm|ogg|opus|m4a|mp4|mp3|aac|wav|3gp|amr)$');
drop policy if exists "coffrets suppression" on storage.objects;
create policy "coffrets suppression" on storage.objects for delete using (bucket_id = 'coffrets' and public.has_permission('settings.manage'));

create table if not exists public.gift_boxes (
  id text primary key check (id ~ '^[a-z0-9]{10}$'),
  occasion text not null check (char_length(occasion) between 1 and 40),
  recipient text not null check (char_length(trim(recipient)) between 1 and 60),
  sender text not null default '' check (char_length(sender) <= 60),
  lang text not null default 'fr' check (lang in ('fr', 'en', 'pt')),
  verse_ref text check (verse_ref is null or char_length(verse_ref) <= 30),
  wishes text[] not null default '{}' check (coalesce(array_length(wishes, 1), 0) <= 3),
  word text not null default '' check (char_length(word) <= 600),
  photo_path text check (photo_path is null or photo_path ~ '^[a-z0-9]{10}/photo-[a-z0-9]{12}\.(jpg|png|webp)$'),
  audio_path text check (audio_path is null or audio_path ~ '^[a-z0-9]{10}/voix-[a-z0-9]{12}\.[a-z0-9]{2,4}$'),
  tier text not null default 'complet' check (tier in ('simple', 'complet', 'video')),
  -- Notes privées de l’administrateur (nom et téléphone du client, paiement).
  client text not null default '' check (char_length(client) <= 160),
  paid boolean not null default false,
  opened_count int not null default 0,
  first_opened_at timestamptz,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists gift_boxes_created_idx on public.gift_boxes(created_at desc);

alter table public.gift_boxes enable row level security;
alter table public.gift_boxes force row level security;
drop policy if exists "administration" on public.gift_boxes;
create policy "administration" on public.gift_boxes for all
  using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));
grant select, insert, update, delete on public.gift_boxes to authenticated;

-- Ouvre un coffret par son code (sans les notes privées) et compte l’ouverture.
create or replace function public.open_gift_box(p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.gift_boxes;
begin
  if p_id is null or p_id !~ '^[a-z0-9]{10}$' then return null; end if;
  update gift_boxes set opened_count = opened_count + 1, first_opened_at = coalesce(first_opened_at, now())
    where id = p_id returning * into r;
  if r.id is null then return null; end if;
  return jsonb_build_object('id', r.id, 'occasion', r.occasion, 'recipient', r.recipient, 'sender', r.sender, 'lang', r.lang,
    'verse_ref', r.verse_ref, 'wishes', to_jsonb(r.wishes), 'word', r.word, 'photo_path', r.photo_path, 'audio_path', r.audio_path);
end $$;
revoke all on function public.open_gift_box(text) from public;
grant execute on function public.open_gift_box(text) to anon, authenticated;

-- Aperçu du lien partagé (WhatsApp) : seulement le prénom et l’occasion, sans compter d’ouverture.
create or replace function public.gift_box_preview(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('recipient', recipient, 'occasion', occasion, 'lang', lang)
  from gift_boxes where p_id ~ '^[a-z0-9]{10}$' and id = p_id;
$$;
revoke all on function public.gift_box_preview(text) from public;
grant execute on function public.gift_box_preview(text) to anon, authenticated;
