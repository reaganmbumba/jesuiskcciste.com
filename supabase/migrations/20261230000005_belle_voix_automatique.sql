-- Groupes de 3 à 5 chanteurs jusqu'à 80 inscrits (16 groupes, 16es de finale le 21/01).
-- Belle Voix automatique : tirage le 9/01 à 8 h (Kinshasa), duels de groupe créés à leur jour,
-- puis 8es, quarts, demies, 3e place et finale créés tout seuls avec les qualifiés.
-- Arrêt : contest_private key 'auto' = 'off' (bouton dans /admin/concours).
alter table public.voice_groups add column if not exists round text, add column if not exists match_no int;
create unique index if not exists voice_groups_auto_uq on public.voice_groups(round, pool, match_no) where round is not null;
alter table public.voice_entries add column if not exists reg_id uuid;

create table if not exists public.contest_draw (
  reg_id uuid primary key, pool text not null, pos int not null,
  singer_name text not null, parish text not null, song text not null default '',
  singer_key text not null unique check (singer_key ~ '^[a-z0-9]{16}$'),
  created_at timestamptz not null default now(), unique (pool, pos));
alter table public.contest_draw enable row level security;
drop policy if exists "administration" on public.contest_draw;
create policy "administration" on public.contest_draw for all using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));
grant select, insert, update, delete on public.contest_draw to authenticated;

create or replace function public.bv_at(p_day int) returns timestamptz language sql immutable as $$ select make_timestamptz(2027, 1, p_day, 7, 0, 0, 'UTC') $$;

-- Résultat d'un duel : decided, points de chaque côté (3/1/0), votes.
create or replace function public.bv_result(p_group text, out decided boolean, out a uuid, out b uuid, out pa int, out pb int, out va int, out vb int)
language plpgsql stable security definer set search_path = public as $$
declare g voice_groups; ra boolean; rb boolean;
begin
  select * into g from voice_groups where id = p_group;
  select reg_id, audio_path is not null into a, ra from voice_entries where group_id = p_group and slot = 1;
  select reg_id, audio_path is not null into b, rb from voice_entries where group_id = p_group and slot = 2;
  va := (select count(*) from voice_votes where group_id = p_group and slot = 1);
  vb := (select count(*) from voice_votes where group_id = p_group and slot = 2);
  if ra and rb then
    decided := now() >= g.closes_at;
    pa := case when va > vb then 3 when va = vb then 1 else 0 end; pb := case when vb > va then 3 when va = vb then 1 else 0 end;
  else
    decided := now() >= g.created_at + interval '24 hours';
    pa := case when ra then 3 else 0 end; pb := case when rb then 3 else 0 end; va := 0; vb := 0;
  end if;
end $$;

-- Classement d'un groupe : points, différence de votes, votes pour, ordre du tirage.
create or replace function public.bv_table(p_pool text) returns table(reg_id uuid, pts int, diff int, vf int, rnk int)
language sql stable security definer set search_path = public as $$
  with r as (select (public.bv_result(g.id)).* from voice_groups g where g.round = 'groupe' and g.pool = p_pool),
  s as (select d.reg_id, d.pos,
    coalesce(sum(case when r.a = d.reg_id then r.pa when r.b = d.reg_id then r.pb end) filter (where r.decided), 0)::int pts,
    coalesce(sum(case when r.a = d.reg_id then r.va - r.vb when r.b = d.reg_id then r.vb - r.va end) filter (where r.decided), 0)::int diff,
    coalesce(sum(case when r.a = d.reg_id then r.va when r.b = d.reg_id then r.vb end) filter (where r.decided), 0)::int vf
    from contest_draw d left join r on d.reg_id in (r.a, r.b) where d.pool = p_pool group by d.reg_id, d.pos)
  select reg_id, pts, diff, vf, (row_number() over (order by pts desc, diff desc, vf desc, pos))::int from s;
$$;

create or replace function public.bv_score(p_reg uuid) returns bigint language sql stable security definer set search_path = public as $$
  select coalesce((select t.pts::bigint * 100000000 + (t.diff + 10000)::bigint * 10000 + least(t.vf, 9999) from contest_draw d, public.bv_table(d.pool) t where d.reg_id = p_reg and t.reg_id = p_reg), 0) $$;

-- Vainqueur (ou perdant) d'un duel à élimination : plus de votes, sinon forfait, sinon meilleur parcours en groupe.
create or replace function public.bv_ko(p_round text, p_no int, p_winner boolean) returns uuid language plpgsql stable security definer set search_path = public as $$
declare r record; w uuid; l uuid;
begin
  select * into r from public.bv_result((select id from voice_groups where round = p_round and match_no = p_no));
  if r.pa > r.pb or (r.pa = r.pb and public.bv_score(r.a) >= public.bv_score(r.b)) then w := r.a; l := r.b; else w := r.b; l := r.a; end if;
  return case when p_winner then w else l end;
end $$;

create or replace function public.bv_make(p_round text, p_pool text, p_no int, p_label text, p_a uuid, p_b uuid) returns void
language plpgsql security definer set search_path = public as $$
declare gid text := substr(md5(gen_random_uuid()::text), 1, 8);
begin
  if p_a is null or p_b is null or exists (select 1 from voice_groups where round = p_round and pool = p_pool and match_no = p_no) then return; end if;
  insert into voice_groups(id, label, pool, round, match_no, vote_hours, opens_at, closes_at)
    values (gid, p_label, p_pool, p_round, p_no, 24, '2100-01-01', '2100-01-02');
  insert into voice_entries(group_id, slot, singer_name, parish, song, record_token, reg_id)
    select gid, s.slot, d.singer_name, d.parish, d.song, d.singer_key, d.reg_id
    from (values (1, p_a), (2, p_b)) s(slot, reg) join contest_draw d on d.reg_id = s.reg;
end $$;

create or replace function public.voice_auto_tick() returns text
language plpgsql security definer set search_path = public as $$
declare n int; g int; p record; m int; nr int; r int; i int; x int; y int; l int[]; pools text[]; f int; cnt int;
  names text[] := array['16e', '8e', 'quart', 'demi', 'finale']; days int[] := array[21, 23, 25, 27, 29];
  labels text[] := array['Seizième de finale', 'Huitième de finale', 'Quart de finale', 'Demi-finale', 'Finale'];
begin
  if coalesce((select value from contest_private where key = 'auto'), 'on') = 'off' then return 'off'; end if;
  if now() < bv_at(9) then return 'wait'; end if;
  perform pg_advisory_xact_lock(927401);
  if not exists (select 1 from contest_draw) then
    n := (select count(*) from artist_registrations);
    if n < 2 then return 'few'; end if;
    g := case when n >= 48 then 16 when n >= 24 then 8 when n >= 12 then 4 when n >= 6 then 2 else 1 end;
    insert into contest_draw(reg_id, pool, pos, singer_name, parish, song, singer_key)
      select id, 'Groupe ' || chr(65 + ((rn - 1) % g)::int), ((rn - 1) / g + 1)::int, artist_name, parish, song, substr(md5(gen_random_uuid()::text), 1, 16)
      from (select *, row_number() over (order by random()) rn from artist_registrations) s;
  end if;
  -- Phase de groupes : chacun contre chacun, journées réparties du 11 au 19 janvier.
  for p in select pool, count(*)::int n from contest_draw group by pool loop
    m := p.n + p.n % 2; nr := m - 1;
    for r in 0..nr - 1 loop
      exit when now() < bv_at(11 + (r * 8) / greatest(nr - 1, 1));
      l := array[1] || array(select 2 + ((j + r) % (m - 1)) from generate_series(0, m - 2) j);
      for i in 1..m / 2 loop
        x := l[i]; y := l[m + 1 - i];
        if x <= p.n and y <= p.n then
          perform bv_make('groupe', p.pool, r * 10 + i, p.pool || ' · Journée ' || (r + 1),
            (select reg_id from contest_draw where pool = p.pool and pos = x), (select reg_id from contest_draw where pool = p.pool and pos = y));
        end if;
      end loop;
    end loop;
  end loop;
  -- Élimination directe.
  pools := array(select distinct pool from contest_draw order by 1);
  g := array_length(pools, 1);
  f := case when g >= 16 then 1 when g >= 8 then 2 when g >= 4 then 3 when g >= 2 then 4 else 5 end;
  if now() >= bv_at(days[f]) and exists (select 1 from voice_groups where round = 'groupe')
     and not exists (select 1 from voice_groups v where v.round = 'groupe' and not (public.bv_result(v.id)).decided) then
    if g = 1 then
      perform bv_make('finale', '', 1, 'Finale', (select reg_id from bv_table(pools[1]) where rnk = 1), (select reg_id from bv_table(pools[1]) where rnk = 2));
    else
      for i in 1..g / 2 loop
        perform bv_make(names[f], '', i, labels[f] || ' ' || i,
          (select reg_id from bv_table(pools[2 * i - 1]) where rnk = 1), (select reg_id from bv_table(pools[2 * i]) where rnk = 2));
        perform bv_make(names[f], '', g / 2 + i, labels[f] || ' ' || (g / 2 + i),
          (select reg_id from bv_table(pools[2 * i]) where rnk = 1), (select reg_id from bv_table(pools[2 * i - 1]) where rnk = 2));
      end loop;
    end if;
  end if;
  for r in f + 1..5 loop
    cnt := (select count(*) from voice_groups where round = names[r - 1]);
    exit when cnt = 0 or exists (select 1 from voice_groups v where v.round = names[r - 1] and not (public.bv_result(v.id)).decided);
    if names[r] = 'finale' and cnt = 2 and now() >= bv_at(28) then
      perform bv_make('3e', '', 1, 'Match pour la 3e place', bv_ko('demi', 1, false), bv_ko('demi', 2, false));
    end if;
    exit when now() < bv_at(days[r]);
    for i in 1..cnt / 2 loop
      perform bv_make(names[r], '', i, labels[r] || case when r < 5 then ' ' || i else '' end, bv_ko(names[r - 1], 2 * i - 1, true), bv_ko(names[r - 1], 2 * i, true));
    end loop;
  end loop;
  return 'ok';
end $$;
revoke all on function public.voice_auto_tick() from public;
grant execute on function public.voice_auto_tick() to anon, authenticated;
revoke all on function public.bv_make(text, text, int, text, uuid, uuid) from public, anon, authenticated;

-- Espace personnel du chanteur : /concours/moi/<clé>.
create or replace function public.voice_my_duels(p_key text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('singer_name', d.singer_name, 'parish', d.parish, 'pool', d.pool,
    'group', (select jsonb_agg(jsonb_build_object('singer_name', o.singer_name, 'parish', o.parish) order by o.pos) from contest_draw o where o.pool = d.pool),
    'duels', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'label', g.label, 'opens_at', g.opens_at, 'closes_at', g.closes_at,
      'record_until', g.created_at + interval '24 hours', 'recorded', e.audio_path is not null,
      'opponent', (select jsonb_build_object('singer_name', o.singer_name, 'parish', o.parish, 'recorded', o.audio_path is not null) from voice_entries o where o.group_id = g.id and o.slot <> e.slot limit 1)) order by g.created_at)
      from voice_entries e join voice_groups g on g.id = e.group_id where e.reg_id = d.reg_id), '[]'::jsonb))
  from contest_draw d where d.singer_key = p_key and char_length(p_key) = 16;
$$;
grant execute on function public.voice_my_duels(text) to anon, authenticated;
