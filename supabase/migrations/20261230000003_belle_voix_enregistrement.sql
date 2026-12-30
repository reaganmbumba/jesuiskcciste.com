-- Belle Voix : chaque chanteur enregistre sa voix sur le site (lien personnel).
-- Personne ne peut écouter avant que les 2 voix soient là ; le vote s'ouvre alors pour vote_hours heures.
alter table public.voice_entries add column if not exists record_token text, alter column audio_path drop not null, drop constraint if exists voice_entries_audio_path_check;
alter table public.voice_groups add column if not exists vote_hours int not null default 24 check (vote_hours between 1 and 168);
insert into storage.buckets (id, name, public, file_size_limit) values ('belle-voix', 'belle-voix', false, 8388608) on conflict (id) do update set public = false;

create or replace function public.voice_file_ok(p_name text, p_listen boolean) returns boolean
language sql stable security definer set search_path = public as $$
  select case when p_listen then not exists (select 1 from voice_entries e where e.group_id = split_part(p_name, '/', 1) and e.audio_path is null)
    else exists (select 1 from voice_entries e where e.group_id = split_part(p_name, '/', 1) and e.audio_path is null and e.record_token is not null
      and split_part(p_name, '/', 2) ~ ('^' || e.record_token || '-[a-z0-9]{6}\.(webm|ogg|m4a|mp4|mp3|wav|aac)$')) end;
$$;
grant execute on function public.voice_file_ok(text, boolean) to anon, authenticated;
drop policy if exists "belle voix depot" on storage.objects;
create policy "belle voix depot" on storage.objects for insert to anon, authenticated with check (bucket_id = 'belle-voix' and public.voice_file_ok(name, false));
drop policy if exists "belle voix ecoute" on storage.objects;
create policy "belle voix ecoute" on storage.objects for select to anon, authenticated using (bucket_id = 'belle-voix' and public.voice_file_ok(name, true));
drop policy if exists "belle voix admin" on storage.objects;
create policy "belle voix admin" on storage.objects for all to authenticated using (bucket_id = 'belle-voix' and public.has_permission('settings.manage')) with check (bucket_id = 'belle-voix' and public.has_permission('settings.manage'));

-- Page publique : la voix n'est donnée qu'une fois les 2 voix enregistrées.
create or replace function public.voice_group_public(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', g.id, 'label', g.label, 'pool', g.pool, 'opens_at', g.opens_at, 'closes_at', g.closes_at, 'revealed', now() >= g.closes_at,
    'voices', coalesce((select jsonb_agg(jsonb_build_object('slot', e.slot, 'recorded', e.audio_path is not null,
      'audio_path', case when not exists (select 1 from voice_entries x where x.group_id = g.id and x.audio_path is null) then e.audio_path end,
      'singer_name', e.singer_name, 'parish', e.parish, 'song', e.song) order by e.slot) from voice_entries e where e.group_id = g.id), '[]'::jsonb),
    'votes', coalesce((select jsonb_agg(jsonb_build_object('slot', v.slot, 'voter_name', v.voter_name, 'voter_parish', v.voter_parish, 'created_at', v.created_at) order by v.created_at) from voice_votes v where v.group_id = g.id), '[]'::jsonb))
  from voice_groups g where g.id = p_id;
$$;

-- Page du chanteur (lien personnel).
create or replace function public.voice_singer(p_group text, p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('label', g.label, 'singer_name', e.singer_name, 'parish', e.parish, 'recorded', e.audio_path is not null, 'vote_hours', g.vote_hours,
    'others', (select jsonb_agg(jsonb_build_object('singer_name', o.singer_name, 'parish', o.parish, 'recorded', o.audio_path is not null)) from voice_entries o where o.group_id = g.id and o.slot <> e.slot))
  from voice_entries e join voice_groups g on g.id = e.group_id where e.group_id = p_group and e.record_token = p_token and char_length(p_token) = 16;
$$;

create or replace function public.voice_submit(p_group text, p_token text, p_path text) returns text
language plpgsql security definer set search_path = public as $$
declare e public.voice_entries;
begin
  select * into e from voice_entries where group_id = p_group and record_token = p_token and char_length(p_token) = 16;
  if e.group_id is null then return 'missing'; end if;
  if e.audio_path is not null then return 'already'; end if;
  if p_path !~ ('^' || p_group || '/' || p_token || '-[a-z0-9]{6}\.[a-z0-9]{2,4}$')
    or not exists (select 1 from storage.objects where bucket_id = 'belle-voix' and name = p_path) then return 'invalid'; end if;
  update voice_entries set audio_path = 'belle-voix/' || p_path where group_id = p_group and slot = e.slot;
  if not exists (select 1 from voice_entries where group_id = p_group and audio_path is null) then
    update voice_groups set opens_at = now(), closes_at = now() + make_interval(hours => vote_hours) where id = p_group;
  end if;
  return 'ok';
end $$;
grant execute on function public.voice_singer(text, text), public.voice_submit(text, text, text) to anon, authenticated;
