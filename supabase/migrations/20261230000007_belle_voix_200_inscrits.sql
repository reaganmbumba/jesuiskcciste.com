-- Belle Voix jusqu'à 200 inscrits et plus (Reagan 2026-12-30) : groupes après Z (AA, AB…),
-- 32es de finale (64 qualifiés) à partir de 32 groupes, journées de groupe 11, 14 et 17 dans ce cas.
create or replace function public.bv_new_pool() returns text language sql stable security definer set search_path = public as $$
  select 'Groupe ' || n from (select i, case when i < 26 then chr(65 + i) else chr(64 + i / 26) || chr(65 + i % 26) end n from generate_series(0, 77) i) x
  where not exists (select 1 from contest_draw where pool = 'Groupe ' || x.n) order by i limit 1 $$;

create or replace function public.voice_auto_tick() returns text
language plpgsql security definer set search_path = public as $$
declare p record; m int; nr int; r int; i int; x int; y int; l int[]; g int; q int; f int; cnt int; o int[]; o2 int[]; s uuid[]; span int;
  names text[] := array['32e', '16e', '8e', 'quart', 'demi', 'finale']; days int[] := array[19, 21, 23, 25, 27, 29];
  labels text[] := array['Trente-deuxième de finale', 'Seizième de finale', 'Huitième de finale', 'Quart de finale', 'Demi-finale', 'Finale'];
begin
  if coalesce((select value from contest_private where key = 'auto'), 'on') = 'off' then return 'off'; end if;
  perform public.bv_assign(id) from artist_registrations where id not in (select reg_id from contest_draw)
    and not exists (select 1 from contest_private where key = 'groupes_fermes') order by created_at;
  if now() < bv_at(9) then return 'wait'; end if;
  perform pg_advisory_xact_lock(927401);
  perform public.bv_close_groups();
  g := (select count(distinct pool) from contest_draw);
  -- 32 groupes ou plus : journées les 11, 14 et 17, pour les 32es le 19.
  span := case when g >= 32 then 6 else 8 end;
  -- Phase de groupes : chacun contre chacun, journées réparties du 11 au 19 janvier.
  for p in select pool, count(*)::int n from contest_draw group by pool having count(*) >= 2 loop
    m := p.n + p.n % 2; nr := m - 1;
    for r in 0..nr - 1 loop
      exit when now() < bv_at(11 + (r * span) / greatest(nr - 1, 1));
      l := array[1] || array(select 2 + ((j + r) % (m - 1)) from generate_series(0, m - 2) j);
      for i in 1..m / 2 loop
        x := l[i]; y := l[m + 1 - i];
        if x <= p.n and y <= p.n then
          perform bv_make('groupe', p.pool, r * 10 + i, p.pool || ' · Journée ' || (r + 1),
            (select reg_id from contest_draw where pool = p.pool order by pos offset x - 1 limit 1), (select reg_id from contest_draw where pool = p.pool order by pos offset y - 1 limit 1));
        end if;
      end loop;
    end loop;
  end loop;
  -- Élimination directe : les 2 premiers de chaque groupe ; s'il y en a trop pour un tableau
  -- de 2, 4, 8, 16 ou 32, les meilleurs passent (1ers d'abord, puis les meilleurs 2es).
  q := 2; while q * 2 <= least(2 * g, 64) loop q := q * 2; end loop;
  f := 7 - (ln(q) / ln(2))::int;
  if g >= 1 and now() >= bv_at(days[f]) and exists (select 1 from voice_groups where round = 'groupe')
     and not exists (select 1 from voice_groups v where v.round = 'groupe' and not (public.bv_result(v.id)).decided)
     and not exists (select 1 from voice_groups where round = names[f]) then
    s := array(select t.reg_id from (select distinct pool from contest_draw) pp, public.bv_table(pp.pool) t where t.rnk <= 2
      order by t.rnk, t.pts desc, t.diff desc, t.vf desc, pp.pool limit q);
    o := array[1, 2];
    while array_length(o, 1) < q loop
      o2 := '{}'; foreach x in array o loop o2 := o2 || x || (2 * array_length(o, 1) + 1 - x); end loop; o := o2;
    end loop;
    for i in 1..q / 2 loop
      perform bv_make(names[f], '', i, labels[f] || case when f < 6 then ' ' || i else '' end, s[o[2 * i - 1]], s[o[2 * i]]);
    end loop;
  end if;
  for r in f + 1..6 loop
    cnt := (select count(*) from voice_groups where round = names[r - 1]);
    exit when cnt = 0 or exists (select 1 from voice_groups v where v.round = names[r - 1] and not (public.bv_result(v.id)).decided);
    if names[r] = 'finale' and cnt = 2 and now() >= bv_at(28) then
      perform bv_make('3e', '', 1, 'Match pour la 3e place', bv_ko('demi', 1, false), bv_ko('demi', 2, false));
    end if;
    exit when now() < bv_at(days[r]);
    for i in 1..cnt / 2 loop
      perform bv_make(names[r], '', i, labels[r] || case when r < 6 then ' ' || i else '' end, bv_ko(names[r - 1], 2 * i - 1, true), bv_ko(names[r - 1], 2 * i, true));
    end loop;
  end loop;
  return 'ok';
end $$;
revoke all on function public.voice_auto_tick() from public;
grant execute on function public.voice_auto_tick() to anon, authenticated;

-- Le 9/01 : le plus petit groupe (1 ou 2 chanteurs) part d'abord, vers les plus petits groupes
-- (ex. 4 + 2 + 1 donne 4 + 3, et non 5 + 2).
create or replace function public.bv_close_groups() returns void
language plpgsql security definer set search_path = public as $$
declare sp text; x record; best text;
begin
  if exists (select 1 from contest_private where key = 'groupes_fermes') then return; end if;
  perform public.bv_assign(id) from artist_registrations where id not in (select reg_id from contest_draw) order by created_at;
  loop
    select pool into sp from contest_draw group by pool having count(*) <= 2 order by count(*), pool limit 1;
    exit when sp is null or (select count(distinct pool) from contest_draw) <= 1;
    for x in select d.* from contest_draw d where d.pool = sp order by d.pos loop
      best := null;
      select pool into best from contest_draw where pool <> sp group by pool having count(*) < 5
        order by count(*), public.bv_pen(pool, x.parish, null), pool limit 1;
      exit when best is null;
      update contest_draw set pool = best, pos = (select max(pos) from contest_draw where pool = best) + 1 where reg_id = x.reg_id;
    end loop;
    exit when exists (select 1 from contest_draw where pool = sp);
  end loop;
  insert into contest_private(key, value) values ('groupes_fermes', now()::text) on conflict do nothing;
end $$;
revoke all on function public.bv_close_groups() from public, anon, authenticated;
