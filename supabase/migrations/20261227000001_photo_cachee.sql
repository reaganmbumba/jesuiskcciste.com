-- =====================================================================
-- « La photo cachée » (/jeux/photo-cachee) : classement en ligne.
-- 20 cases ; une bonne réponse vaut 50 à 100 points, une erreur retire
-- 20 points : 2 000 points au plus. Le score est enregistré quand la photo
-- est entièrement découverte (hits = 20 cases, best_combo = meilleure série).
-- Garde les règles des feux d'artifice et du duel des paroisses.
-- Nécessite 20261225000003_duel_100_questions.sql. Peut être recollé sans risque.
-- =====================================================================

alter table public.game_scores drop constraint if exists game_scores_game_check;
alter table public.game_scores add constraint game_scores_game_check
  check (game in ('trois-balles', 'trois-signes', 'feux-unicite', 'duel-paroisses', 'photo-cachee'));

create or replace function public.game_score_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.created_at := now();
  new.player_name := trim(regexp_replace(new.player_name, '\s+', ' ', 'g'));
  new.parish := trim(regexp_replace(new.parish, '\s+', ' ', 'g'));
  if (select count(*) from game_scores where created_at > now() - interval '1 minute') >= 600 then
    raise exception 'Trop de scores en peu de temps, réessayez dans une minute';
  end if;
  -- Feux d'artifice : chaque bonne parole vaut 10 à 50 points, 300 au plus en 3 minutes.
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
  -- Duel des paroisses : 100 questions, chaque bonne réponse vaut 10 à 20 points (2 000 au plus).
  if new.game = 'duel-paroisses' then
    if not public.is_official_parish(new.parish) then
      raise exception 'Choisissez votre paroisse dans la liste officielle';
    end if;
    if new.hits is null or new.best_combo is null
       or new.hits < 1 or new.hits > 100
       or new.best_combo > new.hits
       or new.score < new.hits * 10
       or new.score > new.hits * 20
       or new.level <> 1 then
      raise exception 'Score impossible pour ce jeu';
    end if;
    if exists (select 1 from game_scores s where s.game = 'duel-paroisses'
               and lower(s.player_name) = lower(new.player_name) and s.parish = new.parish
               and s.created_at > now() - interval '3 seconds') then
      raise exception 'Une partie à la fois, réessayez dans quelques secondes';
    end if;
  end if;
  -- Photo cachée : 20 cases, 50 à 100 points par bonne réponse, -20 par erreur (2 000 au plus).
  if new.game = 'photo-cachee' then
    if new.hits is null or new.best_combo is null
       or new.hits <> 20
       or new.best_combo < 1 or new.best_combo > 20
       or new.score % 10 <> 0
       or new.score > 2000
       or new.level <> 1 then
      raise exception 'Score impossible pour ce jeu';
    end if;
    if exists (select 1 from game_scores s where s.game = 'photo-cachee'
               and lower(s.player_name) = lower(new.player_name) and s.parish = new.parish
               and s.created_at > now() - interval '20 seconds') then
      raise exception 'Une partie à la fois, réessayez dans quelques secondes';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists game_scores_before_insert on public.game_scores;
create trigger game_scores_before_insert before insert on public.game_scores for each row execute function public.game_score_before_insert();
