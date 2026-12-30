-- Belle Voix : le groupe est donné dès l'inscription (Reagan 2026-12-30), en mélangeant
-- les paroisses et les lieux ; 3 groupes ouverts à la fois pour ne pas remplir un groupe
-- avec ceux qui arrivent à la suite. Le 9/01, les groupes de 1 ou 2 chanteurs sont répartis
-- dans les autres. Élimination directe pour n'importe quel nombre de groupes.
create or replace function public.bv_place(p text) returns text language sql immutable as $$ select lower(coalesce(substring(p from '\(([^)]*)\)\s*$'), '')) $$;

-- Pénalité : même paroisse 100, même lieu (ville, province ou pays) 10.
create or replace function public.bv_pen(p_pool text, p_parish text, p_except uuid) returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(case when d.parish = p_parish then 100 when public.bv_place(d.parish) <> '' and public.bv_place(d.parish) = public.bv_place(p_parish) then 10 else 0 end), 0)::int
  from contest_draw d where d.pool = p_pool and d.reg_id is distinct from p_except $$;

create or replace function public.bv_new_pool() returns text language sql stable security definer set search_path = public as $$
  select 'Groupe ' || chr(65 + i) from generate_series(0, 25) i where not exists (select 1 from contest_draw where pool = 'Groupe ' || chr(65 + i)) order by i limit 1 $$;

create or replace function public.bv_assign(p_reg uuid) returns text
language plpgsql security definer set search_path = public as $$
declare r artist_registrations; k text; best text; score int; nopen int;
begin
  select singer_key into k from contest_draw where reg_id = p_reg;
  if k is not null then return k; end if;
  select * into r from artist_registrations where id = p_reg;
  if r.id is null then return null; end if;
  perform pg_advisory_xact_lock(927401);
  nopen := (select count(*) from (select pool from contest_draw group by pool having count(*) < 4) x);
  select pool, public.bv_pen(pool, r.parish, null) + count(*)::int into best, score
    from contest_draw group by pool having count(*) < 4 order by 2, random() limit 1;
  if best is null or nopen < 3 or score >= 100 then best := coalesce(public.bv_new_pool(), best); end if;
  k := substr(md5(gen_random_uuid()::text), 1, 16);
  insert into contest_draw(reg_id, pool, pos, singer_name, parish, song, singer_key)
    values (r.id, best, coalesce((select max(pos) from contest_draw where pool = best), 0) + 1, r.artist_name, r.parish, r.song, k);
  return k;
end $$;
revoke all on function public.bv_assign(uuid) from public, anon, authenticated;

-- Le 9/01 : chacun a un groupe, et un groupe de 1 ou 2 chanteurs est réparti dans les autres (5 au plus).
create or replace function public.bv_close_groups() returns void
language plpgsql security definer set search_path = public as $$
declare x record; best text;
begin
  if exists (select 1 from contest_private where key = 'groupes_fermes') then return; end if;
  perform public.bv_assign(id) from artist_registrations where id not in (select reg_id from contest_draw) order by created_at;
  for x in select d.* from contest_draw d where d.pool in (select pool from contest_draw group by pool having count(*) <= 2) order by d.pool, d.pos loop
    select pool into best from contest_draw where pool <> x.pool and pool not in (select pool from contest_draw group by pool having count(*) <= 2)
      group by pool having count(*) < 5 order by public.bv_pen(pool, x.parish, null) + count(*)::int, pool limit 1;
    if best is not null then
      update contest_draw set pool = best, pos = (select max(pos) from contest_draw where pool = best) + 1 where reg_id = x.reg_id;
    end if;
  end loop;
  insert into contest_private(key, value) values ('groupes_fermes', now()::text) on conflict do nothing;
end $$;
revoke all on function public.bv_close_groups() from public, anon, authenticated;

-- Inscription : renvoie 'ok:<clé>' (lien personnel) et donne le groupe tout de suite.
create or replace function public.register_artist(p_name text, p_whatsapp text, p_parish text, p_song text) returns text
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if p_name is null or char_length(trim(p_name)) < 2 or char_length(trim(p_name)) > 60 then return 'invalid'; end if;
  if p_whatsapp is null or p_whatsapp !~ '^\+[0-9]{7,15}$' then return 'whatsapp'; end if;
  if not public.is_official_parish(p_parish) then return 'parish'; end if;
  if (select count(*) from artist_registrations where created_at > now() - interval '1 minute') > 30 then return 'busy'; end if;
  begin
    insert into artist_registrations(artist_name, whatsapp, parish, song)
      values (regexp_replace(trim(p_name), '\s+', ' ', 'g'), p_whatsapp, p_parish, left(trim(coalesce(p_song, '')), 80)) returning id into rid;
  exception when unique_violation then
    return 'already';
  end;
  if exists (select 1 from contest_private where key = 'groupes_fermes') then return 'ok'; end if;
  return 'ok:' || public.bv_assign(rid);
end $$;

-- Les groupes, visibles par tous (noms et paroisses seulement).
create or replace function public.voice_draw_public() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('pool', pool, 'singers', s) order by pool), '[]'::jsonb) from (
    select pool, jsonb_agg(jsonb_build_object('singer_name', singer_name, 'parish', parish) order by pos) s from contest_draw group by pool) x $$;
grant execute on function public.voice_draw_public() to anon, authenticated;

-- Messages WhatsApp déjà envoyés par l'administration.
create table if not exists public.contest_sent (key text primary key check (char_length(key) <= 120), sent_at timestamptz not null default now());
alter table public.contest_sent enable row level security;
drop policy if exists "administration" on public.contest_sent;
create policy "administration" on public.contest_sent for all using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));
grant select, insert, update, delete on public.contest_sent to authenticated;

create or replace function public.voice_auto_tick() returns text
language plpgsql security definer set search_path = public as $$
declare p record; m int; nr int; r int; i int; x int; y int; l int[]; g int; q int; f int; cnt int; o int[]; o2 int[]; s uuid[];
  names text[] := array['16e', '8e', 'quart', 'demi', 'finale']; days int[] := array[21, 23, 25, 27, 29];
  labels text[] := array['Seizième de finale', 'Huitième de finale', 'Quart de finale', 'Demi-finale', 'Finale'];
begin
  if coalesce((select value from contest_private where key = 'auto'), 'on') = 'off' then return 'off'; end if;
  perform public.bv_assign(id) from artist_registrations where id not in (select reg_id from contest_draw)
    and not exists (select 1 from contest_private where key = 'groupes_fermes') order by created_at;
  if now() < bv_at(9) then return 'wait'; end if;
  perform pg_advisory_xact_lock(927401);
  perform public.bv_close_groups();
  -- Phase de groupes : chacun contre chacun, journées réparties du 11 au 19 janvier.
  for p in select pool, count(*)::int n from contest_draw group by pool having count(*) >= 2 loop
    m := p.n + p.n % 2; nr := m - 1;
    for r in 0..nr - 1 loop
      exit when now() < bv_at(11 + (r * 8) / greatest(nr - 1, 1));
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
  g := (select count(distinct pool) from contest_draw);
  q := 2; while q * 2 <= least(2 * g, 32) loop q := q * 2; end loop;
  f := 6 - (ln(q) / ln(2))::int;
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
      perform bv_make(names[f], '', i, labels[f] || case when f < 5 then ' ' || i else '' end, s[o[2 * i - 1]], s[o[2 * i]]);
    end loop;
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

-- Les inscrits d'avant reçoivent leur groupe tout de suite.
select public.voice_auto_tick();
