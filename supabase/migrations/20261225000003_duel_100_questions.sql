-- =====================================================================
-- « Le duel des paroisses » passe à 100 questions.
-- On peut s'arrêter et reprendre plus tard : le score est enregistré
-- toutes les 10 questions, à l'arrêt et à la fin.
-- Une bonne réponse vaut 10 à 20 points : 2 000 points au plus.
-- Remplace seulement le contrôle des scores (les feux d'artifice gardent
-- leurs règles). Nécessite 20261225000002_duel_paroisses.sql.
-- Peut être recollé sans risque.
-- =====================================================================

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
  return new;
end $$;
drop trigger if exists game_scores_before_insert on public.game_scores;
create trigger game_scores_before_insert before insert on public.game_scores for each row execute function public.game_score_before_insert();
