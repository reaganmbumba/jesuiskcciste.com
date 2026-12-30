-- Belle Voix : 24 h après la création du duel pour enregistrer sa voix. Après, plus d'envoi :
-- le chanteur qui n'a pas enregistré perd par forfait (calculé sur le site).
create or replace function public.voice_record_until(p_group text) returns timestamptz
language sql stable security definer set search_path = public as $$ select created_at + interval '24 hours' from voice_groups where id = p_group $$;
grant execute on function public.voice_record_until(text) to anon, authenticated;

create or replace function public.voice_file_ok(p_name text, p_listen boolean) returns boolean
language sql stable security definer set search_path = public as $$
  select case when p_listen then not exists (select 1 from voice_entries e where e.group_id = split_part(p_name, '/', 1) and e.audio_path is null)
    else now() < public.voice_record_until(split_part(p_name, '/', 1)) and exists (select 1 from voice_entries e where e.group_id = split_part(p_name, '/', 1) and e.audio_path is null and e.record_token is not null
      and split_part(p_name, '/', 2) ~ ('^' || e.record_token || '-[a-z0-9]{6}\.(webm|ogg|m4a|mp4|mp3|wav|aac)$')) end;
$$;

create or replace function public.voice_submit(p_group text, p_token text, p_path text) returns text
language plpgsql security definer set search_path = public as $$
declare e public.voice_entries;
begin
  select * into e from voice_entries where group_id = p_group and record_token = p_token and char_length(p_token) = 16;
  if e.group_id is null then return 'missing'; end if;
  if e.audio_path is not null then return 'already'; end if;
  if now() >= public.voice_record_until(p_group) then return 'late'; end if;
  if p_path !~ ('^' || p_group || '/' || p_token || '-[a-z0-9]{6}\.[a-z0-9]{2,4}$')
    or not exists (select 1 from storage.objects where bucket_id = 'belle-voix' and name = p_path) then return 'invalid'; end if;
  update voice_entries set audio_path = 'belle-voix/' || p_path where group_id = p_group and slot = e.slot;
  if not exists (select 1 from voice_entries where group_id = p_group and audio_path is null) then
    update voice_groups set opens_at = now(), closes_at = now() + make_interval(hours => vote_hours) where id = p_group;
  end if;
  return 'ok';
end $$;

-- Ajoute record_until (et recorded pour chaque chanteur dans la liste).
create or replace function public.voice_group_public(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', g.id, 'label', g.label, 'pool', g.pool, 'opens_at', g.opens_at, 'closes_at', g.closes_at, 'revealed', now() >= g.closes_at, 'record_until', g.created_at + interval '24 hours',
    'voices', coalesce((select jsonb_agg(jsonb_build_object('slot', e.slot, 'recorded', e.audio_path is not null,
      'audio_path', case when not exists (select 1 from voice_entries x where x.group_id = g.id and x.audio_path is null) then e.audio_path end,
      'singer_name', e.singer_name, 'parish', e.parish, 'song', e.song) order by e.slot) from voice_entries e where e.group_id = g.id), '[]'::jsonb),
    'votes', coalesce((select jsonb_agg(jsonb_build_object('slot', v.slot, 'voter_name', v.voter_name, 'voter_parish', v.voter_parish, 'created_at', v.created_at) order by v.created_at) from voice_votes v where v.group_id = g.id), '[]'::jsonb))
  from voice_groups g where g.id = p_id;
$$;

create or replace function public.voice_groups_list() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'label', g.label, 'pool', g.pool, 'opens_at', g.opens_at, 'closes_at', g.closes_at, 'record_until', g.created_at + interval '24 hours',
    'entries', (select coalesce(jsonb_agg(jsonb_build_object('slot', e.slot, 'singer_name', e.singer_name, 'parish', e.parish, 'recorded', e.audio_path is not null,
      'votes', (select count(*) from voice_votes v where v.group_id = g.id and v.slot = e.slot))), '[]'::jsonb) from voice_entries e where e.group_id = g.id))
    order by g.opens_at desc), '[]'::jsonb)
  from (select * from voice_groups order by opens_at desc limit 300) g;
$$;

-- Réglages privés du concours (ex. paiement pour l'étranger) : lisibles par l'administration seulement.
create table if not exists public.contest_private (key text primary key check (key ~ '^[a-z_]{2,40}$'), value text not null default '' check (char_length(value) <= 2000));
alter table public.contest_private enable row level security;
drop policy if exists "administration" on public.contest_private;
create policy "administration" on public.contest_private for all using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));
grant select, insert, update, delete on public.contest_private to authenticated;
