-- =====================================================================
-- Concours des artistes (/concours/<code>) : duels de chant entre paroisses.
-- L'administrateur crée un duel dans /admin/concours avec deux vocaux.
-- Le public écoute l'artiste 1 puis l'artiste 2, puis vote avec son nom et sa
-- paroisse. Les votes sont PUBLICS : nom, paroisse et choix de chaque votant
-- sont affichés (c'est la règle du concours). La clé du téléphone, elle,
-- n'est jamais montrée.
-- Un vote par téléphone et un vote par nom + paroisse, pour chaque duel.
-- Peut être recollé sans risque.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('concours-artistes', 'concours-artistes', true, 20971520,
   array['audio/webm','audio/ogg','audio/opus','audio/mp4','audio/mpeg','audio/aac','audio/wav','audio/x-wav','audio/x-m4a','audio/m4a','audio/3gpp','audio/amr','video/webm','video/mp4'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "concours artistes dépôt" on storage.objects;
create policy "concours artistes dépôt" on storage.objects for insert to authenticated with check (
  bucket_id = 'concours-artistes' and public.has_permission('settings.manage')
  and name ~ '^[a-z0-9]{8}/[ab]-[a-z0-9]{12}\.(webm|ogg|opus|m4a|mp4|mp3|aac|wav|3gp|amr)$');
drop policy if exists "concours artistes suppression" on storage.objects;
create policy "concours artistes suppression" on storage.objects for delete using (bucket_id = 'concours-artistes' and public.has_permission('settings.manage'));

create table if not exists public.artist_duels (
  id text primary key check (id ~ '^[a-z0-9]{8}$'),
  label text not null check (char_length(trim(label)) between 1 and 80),
  a_name text not null check (char_length(trim(a_name)) between 1 and 60),
  a_parish text not null check (char_length(a_parish) between 1 and 100),
  a_song text not null default '' check (char_length(a_song) <= 80),
  a_audio_path text not null check (a_audio_path ~ '^[a-z0-9]{8}/a-[a-z0-9]{12}\.[a-z0-9]{2,4}$'),
  b_name text not null check (char_length(trim(b_name)) between 1 and 60),
  b_parish text not null check (char_length(b_parish) between 1 and 100),
  b_song text not null default '' check (char_length(b_song) <= 80),
  b_audio_path text not null check (b_audio_path ~ '^[a-z0-9]{8}/b-[a-z0-9]{12}\.[a-z0-9]{2,4}$'),
  opens_at timestamptz not null default now(),
  closes_at timestamptz not null,
  -- Si vrai : les membres des deux paroisses en duel ne peuvent pas voter.
  block_own_parishes boolean not null default false,
  created_at timestamptz not null default now(),
  check (closes_at > opens_at)
);
create index if not exists artist_duels_opens_idx on public.artist_duels(opens_at desc);

alter table public.artist_duels enable row level security;
drop policy if exists "lecture publique" on public.artist_duels;
create policy "lecture publique" on public.artist_duels for select using (true);
drop policy if exists "administration" on public.artist_duels;
create policy "administration" on public.artist_duels for all
  using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));
grant select on public.artist_duels to anon, authenticated;
grant insert, update, delete on public.artist_duels to authenticated;

create table if not exists public.artist_duel_votes (
  id uuid primary key default gen_random_uuid(),
  duel_id text not null references public.artist_duels(id) on delete cascade,
  choice text not null check (choice in ('a', 'b')),
  voter_name text not null check (char_length(trim(voter_name)) between 2 and 60),
  voter_parish text not null check (char_length(voter_parish) between 1 and 100),
  voter_key text not null check (char_length(voter_key) between 10 and 64),
  created_at timestamptz not null default now()
);
create unique index if not exists artist_duel_votes_key_uq on public.artist_duel_votes(duel_id, voter_key);
create unique index if not exists artist_duel_votes_name_uq on public.artist_duel_votes(duel_id, lower(trim(voter_name)), voter_parish);

alter table public.artist_duel_votes enable row level security;
alter table public.artist_duel_votes force row level security;
drop policy if exists "administration" on public.artist_duel_votes;
create policy "administration" on public.artist_duel_votes for all
  using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));
grant select, delete on public.artist_duel_votes to authenticated;

-- Vote : contrôle l'heure, le nom, la paroisse (liste officielle) et les doublons.
create or replace function public.vote_artist_duel(p_duel text, p_choice text, p_name text, p_parish text, p_key text) returns text
language plpgsql security definer set search_path = public as $$
declare d public.artist_duels;
begin
  select * into d from artist_duels where id = p_duel;
  if d.id is null then return 'missing'; end if;
  if now() < d.opens_at then return 'not_open'; end if;
  if now() >= d.closes_at then return 'closed'; end if;
  if p_choice not in ('a', 'b') then return 'invalid'; end if;
  if p_name is null or char_length(trim(p_name)) < 2 or char_length(trim(p_name)) > 60 then return 'invalid'; end if;
  if p_key is null or char_length(p_key) < 10 or char_length(p_key) > 64 then return 'invalid'; end if;
  if not public.is_official_parish(p_parish) then return 'parish'; end if;
  if d.block_own_parishes and p_parish in (d.a_parish, d.b_parish) then return 'own_parish'; end if;
  begin
    insert into artist_duel_votes(duel_id, choice, voter_name, voter_parish, voter_key)
      values (p_duel, p_choice, regexp_replace(trim(p_name), '\s+', ' ', 'g'), p_parish, p_key);
  exception when unique_violation then
    return 'already';
  end;
  return 'ok';
end $$;
revoke all on function public.vote_artist_duel(text, text, text, text, text) from public;
grant execute on function public.vote_artist_duel(text, text, text, text, text) to anon, authenticated;

-- Votes publics d'un duel (sans la clé du téléphone).
create or replace function public.artist_duel_votes_public(p_duel text) returns table(choice text, voter_name text, voter_parish text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select v.choice, v.voter_name, v.voter_parish, v.created_at from artist_duel_votes v where v.duel_id = p_duel order by v.created_at;
$$;
revoke all on function public.artist_duel_votes_public(text) from public;
grant execute on function public.artist_duel_votes_public(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Inscriptions des artistes (/concours/inscription) : ouvertes à tous.
-- Le numéro WhatsApp n'est lisible que par l'administration (personne ne
-- peut lister la table sauf settings.manage) ; l'inscription passe par la
-- fonction register_artist.
-- ---------------------------------------------------------------------
create table if not exists public.artist_registrations (
  id uuid primary key default gen_random_uuid(),
  artist_name text not null check (char_length(trim(artist_name)) between 2 and 60),
  whatsapp text not null check (whatsapp ~ '^\+[0-9]{7,15}$'),
  parish text not null check (char_length(parish) between 1 and 100),
  song text not null default '' check (char_length(song) <= 80),
  paid boolean not null default false,
  admin_note text not null default '' check (char_length(admin_note) <= 200),
  created_at timestamptz not null default now()
);
create unique index if not exists artist_registrations_whatsapp_uq on public.artist_registrations(whatsapp);
create index if not exists artist_registrations_created_idx on public.artist_registrations(created_at desc);

alter table public.artist_registrations enable row level security;
alter table public.artist_registrations force row level security;
drop policy if exists "administration" on public.artist_registrations;
create policy "administration" on public.artist_registrations for all
  using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));
grant select, update, delete on public.artist_registrations to authenticated;

create or replace function public.register_artist(p_name text, p_whatsapp text, p_parish text, p_song text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if p_name is null or char_length(trim(p_name)) < 2 or char_length(trim(p_name)) > 60 then return 'invalid'; end if;
  if p_whatsapp is null or p_whatsapp !~ '^\+[0-9]{7,15}$' then return 'whatsapp'; end if;
  if not public.is_official_parish(p_parish) then return 'parish'; end if;
  if (select count(*) from artist_registrations where created_at > now() - interval '1 minute') > 30 then return 'busy'; end if;
  begin
    insert into artist_registrations(artist_name, whatsapp, parish, song)
      values (regexp_replace(trim(p_name), '\s+', ' ', 'g'), p_whatsapp, p_parish, left(trim(coalesce(p_song, '')), 80));
  exception when unique_violation then
    return 'already';
  end;
  return 'ok';
end $$;
revoke all on function public.register_artist(text, text, text, text) from public;
grant execute on function public.register_artist(text, text, text, text) to anon, authenticated;
