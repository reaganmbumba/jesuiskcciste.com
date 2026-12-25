-- =====================================================================
-- Classement en ligne du jeu « Feux d'artifice de l'unicité »
-- (/jeux/feux-unicite). Avant de jouer, le joueur écrit son nom et sa
-- paroisse (sans compte) ; à la fin, son score est enregistré ici avec le
-- nombre de bonnes paroles touchées (hits) et sa meilleure série
-- (best_combo), pour repérer un score impossible.
-- Nécessite game_scores (20261115000001_game_scores.sql).
-- =====================================================================

alter table public.game_scores add column if not exists hits integer check (hits between 0 and 100000);
alter table public.game_scores add column if not exists best_combo integer check (best_combo between 0 and 100000);

alter table public.game_scores drop constraint if exists game_scores_game_check;
alter table public.game_scores add constraint game_scores_game_check
  check (game in ('trois-balles', 'trois-signes', 'feux-unicite'));

-- Contrôles à l'enregistrement. Feux d'artifice : chaque bonne parole vaut
-- 10 à 50 points (série ×1 à ×5) et une partie de 3 minutes ne peut pas
-- dépasser 300 bonnes paroles.
create or replace function public.game_score_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.created_at := now();
  new.player_name := trim(regexp_replace(new.player_name, '\s+', ' ', 'g'));
  new.parish := trim(regexp_replace(new.parish, '\s+', ' ', 'g'));
  if (select count(*) from game_scores where created_at > now() - interval '1 minute') >= 120 then
    raise exception 'Trop de scores en peu de temps, réessayez dans une minute';
  end if;
  if new.game = 'feux-unicite' then
    if new.hits is null or new.best_combo is null
       or new.hits > 300
       or new.best_combo > new.hits
       or new.score % 10 <> 0
       or new.score < new.hits * 10
       or new.score > new.hits * 50 then
      raise exception 'Score impossible pour ce jeu';
    end if;
  end if;
  return new;
end $$;

-- Le classement renvoie aussi hits et best_combo (le type de retour change).
drop function if exists public.game_leaderboard(text, integer);
create function public.game_leaderboard(p_game text, p_limit integer default 5)
returns table (player_name text, parish text, score integer, level integer, created_at timestamptz, hits integer, best_combo integer)
language sql stable security definer set search_path = public as $$
  select t.player_name, t.parish, t.score, t.level, t.created_at, t.hits, t.best_combo
  from (
    select distinct on (lower(s.player_name), lower(s.parish)) s.player_name, s.parish, s.score, s.level, s.created_at, s.hits, s.best_combo
    from game_scores s
    where s.game = p_game
    order by lower(s.player_name), lower(s.parish), s.score desc, s.created_at asc
  ) t
  order by t.score desc, t.created_at asc
  limit least(greatest(coalesce(p_limit, 5), 1), 50)
$$;
grant execute on function public.game_leaderboard(text, integer) to anon, authenticated;
