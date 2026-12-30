-- « La Belle Voix KCC » : duels 1 contre 1 dans des groupes de 4. Noms publics.
alter table public.voice_groups add column if not exists pool text not null default '' check (char_length(pool) <= 40);

create or replace function public.voice_group_public(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', g.id, 'label', g.label, 'pool', g.pool, 'opens_at', g.opens_at, 'closes_at', g.closes_at,
    'revealed', now() >= g.closes_at,
    'voices', coalesce((select jsonb_agg(jsonb_build_object('slot', e.slot, 'audio_path', e.audio_path, 'singer_name', e.singer_name, 'parish', e.parish, 'song', e.song) order by e.slot) from voice_entries e where e.group_id = g.id), '[]'::jsonb),
    'votes', coalesce((select jsonb_agg(jsonb_build_object('slot', v.slot, 'voter_name', v.voter_name, 'voter_parish', v.voter_parish, 'created_at', v.created_at) order by v.created_at) from voice_votes v where v.group_id = g.id), '[]'::jsonb))
  from voice_groups g where g.id = p_id;
$$;

drop function if exists public.voice_groups_list();
create function public.voice_groups_list() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'label', g.label, 'pool', g.pool, 'opens_at', g.opens_at, 'closes_at', g.closes_at,
    'entries', (select coalesce(jsonb_agg(jsonb_build_object('slot', e.slot, 'singer_name', e.singer_name, 'parish', e.parish,
      'votes', (select count(*) from voice_votes v where v.group_id = g.id and v.slot = e.slot))), '[]'::jsonb) from voice_entries e where e.group_id = g.id))
    order by g.opens_at desc), '[]'::jsonb)
  from (select * from voice_groups order by opens_at desc limit 300) g;
$$;
grant execute on function public.voice_groups_list() to anon, authenticated;
