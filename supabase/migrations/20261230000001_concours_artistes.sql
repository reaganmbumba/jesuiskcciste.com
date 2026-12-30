-- =====================================================================
-- Concours « La Voix cachée » (/concours/<code>) : on vote pour une voix,
-- pas pour une personne. Chaque groupe a 2 à 4 voix (« Voix n° 1… »).
-- Pendant le vote, le nom, la paroisse et le chant des chanteurs restent
-- cachés : personne ne peut lire la table, la page passe par la fonction
-- voice_group_public, qui ne les donne qu'après la fin du vote.
-- Les fichiers audio ont un nom au hasard (sans le nom du chanteur).
-- Les votants donnent leur nom et leur paroisse : ils sont PUBLICS.
-- Un vote par téléphone et un vote par nom + paroisse, pour chaque groupe.
-- Peut être recollé sans risque.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('concours-artistes', 'concours-artistes', true, 20971520,
   array['audio/webm','audio/ogg','audio/opus','audio/mp4','audio/mpeg','audio/aac','audio/wav','audio/x-wav','audio/x-m4a','audio/m4a','audio/3gpp','audio/amr','video/webm','video/mp4'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "concours artistes dépôt" on storage.objects;
create policy "concours artistes dépôt" on storage.objects for insert to authenticated with check (
  bucket_id = 'concours-artistes' and public.has_permission('settings.manage')
  and name ~ '^[a-z0-9]{8}/[a-z0-9]{16}\.(webm|ogg|opus|m4a|mp4|mp3|aac|wav|3gp|amr)$');
drop policy if exists "concours artistes suppression" on storage.objects;
create policy "concours artistes suppression" on storage.objects for delete using (bucket_id = 'concours-artistes' and public.has_permission('settings.manage'));

create table if not exists public.voice_groups (
  id text primary key check (id ~ '^[a-z0-9]{8}$'),
  label text not null check (char_length(trim(label)) between 1 and 80),
  opens_at timestamptz not null default now(),
  closes_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (closes_at > opens_at)
);
create index if not exists voice_groups_opens_idx on public.voice_groups(opens_at desc);

create table if not exists public.voice_entries (
  group_id text not null references public.voice_groups(id) on delete cascade,
  slot int not null check (slot between 1 and 4),
  singer_name text not null check (char_length(trim(singer_name)) between 1 and 60),
  parish text not null check (char_length(parish) between 1 and 100),
  song text not null default '' check (char_length(song) <= 80),
  audio_path text not null check (audio_path ~ '^[a-z0-9]{8}/[a-z0-9]{16}\.[a-z0-9]{2,4}$'),
  primary key (group_id, slot)
);

create table if not exists public.voice_votes (
  id uuid primary key default gen_random_uuid(),
  group_id text not null references public.voice_groups(id) on delete cascade,
  slot int not null check (slot between 1 and 4),
  voter_name text not null check (char_length(trim(voter_name)) between 2 and 60),
  voter_parish text not null check (char_length(voter_parish) between 1 and 100),
  voter_key text not null check (char_length(voter_key) between 10 and 64),
  created_at timestamptz not null default now()
);
create unique index if not exists voice_votes_key_uq on public.voice_votes(group_id, voter_key);
create unique index if not exists voice_votes_name_uq on public.voice_votes(group_id, lower(trim(voter_name)), voter_parish);

-- Seule l'administration lit ou écrit ces tables directement.
alter table public.voice_groups enable row level security;
alter table public.voice_entries enable row level security;
alter table public.voice_votes enable row level security;
alter table public.voice_entries force row level security;
alter table public.voice_votes force row level security;
drop policy if exists "administration" on public.voice_groups;
create policy "administration" on public.voice_groups for all using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));
drop policy if exists "administration" on public.voice_entries;
create policy "administration" on public.voice_entries for all using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));
drop policy if exists "administration" on public.voice_votes;
create policy "administration" on public.voice_votes for all using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));
grant select, insert, update, delete on public.voice_groups, public.voice_entries to authenticated;
grant select, delete on public.voice_votes to authenticated;

-- Un groupe pour la page publique : les voix (numéro + audio) ; le nom, la
-- paroisse et le chant seulement après la fin du vote ; les votes publics.
create or replace function public.voice_group_public(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when g.id is null then null else jsonb_build_object(
    'id', g.id, 'label', g.label, 'opens_at', g.opens_at, 'closes_at', g.closes_at,
    'revealed', now() >= g.closes_at,
    'voices', coalesce((select jsonb_agg(jsonb_build_object(
        'slot', e.slot, 'audio_path', e.audio_path,
        'singer_name', case when now() >= g.closes_at then e.singer_name end,
        'parish', case when now() >= g.closes_at then e.parish end,
        'song', case when now() >= g.closes_at then e.song end) order by e.slot)
      from voice_entries e where e.group_id = g.id), '[]'::jsonb),
    'votes', coalesce((select jsonb_agg(jsonb_build_object('slot', v.slot, 'voter_name', v.voter_name, 'voter_parish', v.voter_parish, 'created_at', v.created_at) order by v.created_at)
      from voice_votes v where v.group_id = g.id), '[]'::jsonb)
  ) end
  from (select 1) one left join voice_groups g on g.id = p_id and p_id ~ '^[a-z0-9]{8}$';
$$;
revoke all on function public.voice_group_public(text) from public;
grant execute on function public.voice_group_public(text) to anon, authenticated;

-- Liste publique des groupes (sans les chanteurs).
create or replace function public.voice_groups_list() returns table(id text, label text, opens_at timestamptz, closes_at timestamptz, voices int)
language sql stable security definer set search_path = public as $$
  select g.id, g.label, g.opens_at, g.closes_at, (select count(*)::int from voice_entries e where e.group_id = g.id)
  from voice_groups g order by g.opens_at desc limit 300;
$$;
revoke all on function public.voice_groups_list() from public;
grant execute on function public.voice_groups_list() to anon, authenticated;

-- Vote : contrôle l'heure, le numéro de la voix, le nom, la paroisse et les doublons.
create or replace function public.vote_voice(p_group text, p_slot int, p_name text, p_parish text, p_key text) returns text
language plpgsql security definer set search_path = public as $$
declare g public.voice_groups;
begin
  select * into g from voice_groups where id = p_group;
  if g.id is null then return 'missing'; end if;
  if now() < g.opens_at then return 'not_open'; end if;
  if now() >= g.closes_at then return 'closed'; end if;
  if not exists (select 1 from voice_entries where group_id = p_group and slot = p_slot) then return 'invalid'; end if;
  if p_name is null or char_length(trim(p_name)) < 2 or char_length(trim(p_name)) > 60 then return 'invalid'; end if;
  if p_key is null or char_length(p_key) < 10 or char_length(p_key) > 64 then return 'invalid'; end if;
  if not public.is_official_parish(p_parish) then return 'parish'; end if;
  begin
    insert into voice_votes(group_id, slot, voter_name, voter_parish, voter_key)
      values (p_group, p_slot, regexp_replace(trim(p_name), '\s+', ' ', 'g'), p_parish, p_key);
  exception when unique_violation then
    return 'already';
  end;
  return 'ok';
end $$;
revoke all on function public.vote_voice(text, int, text, text, text) from public;
grant execute on function public.vote_voice(text, int, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Inscriptions (/concours/inscription) : ouvertes à toute personne qui chante bien.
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
