-- =====================================================================
-- « Le duel des paroisses » (/jeux/duel-paroisses).
-- 10 questions sur la Bible et la foi KCC. Le joueur choisit sa paroisse
-- dans la liste officielle (179 paroisses, src/content/paroisses.ts).
-- Total d'une paroisse = somme du MEILLEUR score de chacun de ses joueurs
-- (rejouer sans fin n'ajoute rien).
-- Nécessite game_scores (20261115000001_game_scores.sql) et les colonnes
-- hits / best_combo (20261225000001_game_scores_feux_unicite.sql).
-- Peut être recollé sans risque.
-- =====================================================================

-- Colonnes déjà ajoutées par le SQL des feux d'artifice (sans effet si présentes).
alter table public.game_scores add column if not exists hits integer check (hits between 0 and 100000);
alter table public.game_scores add column if not exists best_combo integer check (best_combo between 0 and 100000);

alter table public.game_scores drop constraint if exists game_scores_game_check;
alter table public.game_scores add constraint game_scores_game_check
  check (game in ('trois-balles', 'trois-signes', 'feux-unicite', 'duel-paroisses'));

-- Liste officielle des paroisses, écrite comme sur le site :
-- « Paroisse de Matete (Kinshasa) ».
create or replace function public.is_official_parish(p text) returns boolean
language sql immutable as $$
  select p = any (array[
    'Paroisse de l’Oracle (Kinshasa)',
    'Paroisse de Dallas (États-Unis)',
    'Paroisse de Kalamu (Kinshasa)',
    'Paroisse de KCC (Kinshasa)',
    'Paroisse de Matete (Kinshasa)',
    'Paroisse de Pacific (États-Unis)',
    'Paroisse de l’Ozone (Kinshasa)',
    'Paroisse de Londres (Grande-Bretagne)',
    'Paroisse de Selembao (Kinshasa)',
    'Paroisse de Montréal (Canada)',
    'Paroisse de Ndjili (Kinshasa)',
    'Paroisse de Dublin (Irlande)',
    'Paroisse de Charlotte (États-Unis)',
    'Paroisse de Ntimansi (Kinshasa)',
    'Paroisse Edmonton (Canada)',
    'Paroisse de Bruxelles (Belgique)',
    'Paroisse de Lemba (Kinshasa)',
    'Paroisse de Nebraska (États-Unis)',
    'Paroisse de Paris (France)',
    'Paroisse Atlantic (États-Unis)',
    'Paroisse de Melun (France)',
    'Paroisse de Flandres (Belgique)',
    'Paroisse de Mapela (Kinshasa)',
    'Paroisse de Nzanza (Kongo Central)',
    'Paroisse de Kisenso (Kinshasa)',
    'Paroisse de Versailles (France)',
    'Paroisse Atlantique (Kongo Central)',
    'Paroisse Kimbuala (Kinshasa)',
    'Paroisse de Istanbul (Turquie)',
    'Paroisse de 30 Juin (Kinshasa)',
    'Paroisse de Calgary (Canada)',
    'Paroisse de l’UPN (Kinshasa)',
    'Paroisse de Kinkanda (Kongo Central)',
    'Extension de Brasil (Brésil)',
    'Paroisse Inga (Kongo Central)',
    'Section autonome de Barumbu (Kinshasa)',
    'Paroisse St Étienne (France)',
    'Paroisse de Kimpese (Kongo Central)',
    'Paroisse Camp Teli (Kongo Central)',
    'Paroisse de Minkondo (Kongo Central)',
    'Paroisse du 08 Mars Boma (Kongo Central)',
    'Paroisse de Ngandu (Kinshasa)',
    'Paroisse de Belvédère (Kongo Central)',
    'Paroisse de Malueka (Kinshasa)',
    'Paroisse de 08 Mars (Kinshasa)',
    'Paroisse de Mb Ngungu (Kongo Central)',
    'Section autonome de Kitokimosi (Kinshasa)',
    'Paroisse de Kinsiaku (Kongo Central)',
    'Paroisse de Kindele (Kinshasa)',
    'Paroisse de Nsanga (Kinshasa)',
    'Paroisse Oberhausen (Allemagne)',
    'Paroisse de Camp Luka (Kinshasa)',
    'Paroisse Utah (États-Unis)',
    'Paroisse de 8 Mars 1955 (Congo-Brazzaville)',
    'Paroisse de S’Hertogenbosh (Pays-Bas)',
    'Paroisse de Kintambo (Kinshasa)',
    'Paroisse de Mont-Ngafula (Kinshasa)',
    'Paroisse de Binza (Kinshasa)',
    'Paroisse de Mvuadu (Kongo Central)',
    'Paroisse de Pretoria (Afrique du Sud)',
    'Paroisse de Monaco (Kinshasa)',
    'Paroisse de Mokali (Kinshasa)',
    'Paroisse de Rocha Pinto (Angola)',
    'Paroisse Aéroport (Kinshasa)',
    'Paroisse de Lausanne (Suisse)',
    'Paroisse de Palanca (Angola)',
    'Paroisse de Soyo (Kongo Central)',
    'Paroisse Tshikapa (Kinshasa)',
    'Paroisse des Anc. Combattants (Kinshasa)',
    'Section autonome Mont-Matangi (Kinshasa)',
    'Paroisse de Calemba 2 (Angola)',
    'Paroisse de Sapu (Angola)',
    'Paroisse Kuilu Ngongo (Kongo Central)',
    'Paroisse de Toronto (Canada)',
    'Paroisse de Mpozo (Kongo Central)',
    'Paroisse de Kasangulu (Kinshasa)',
    'Paroisse Bunlongo (Kongo Central)',
    'Paroisse de 4 Fevereiro (Angola)',
    'Paroisse de Inkisi (Kongo Central)',
    'Paroisse de Zango (Angola)',
    'Paroisse de Mpanga (Kinshasa)',
    'Paroisse Mosakoli (Kinshasa)',
    'Paroisse de Kinkole (Kinshasa)',
    'Paroisse de Lukala (Kongo Central)',
    'Section autonome de Kingabwa (Kinshasa)',
    'Paroisse de Pungu (Angola)',
    'Paroisse de Kiveve (Kongo Central)',
    'Paroisse Itonde (Kongo Central)',
    'Paroisse de Petrangol (Angola)',
    'Paroisse Mosakoli (Kongo Central)',
    'Paroisse de Kabondo (Kongo Central)',
    'Paroisse Consolation (Congo-Brazzaville)',
    'Paroisse de Mbangu (Kongo Central)',
    'Paroisse de Cape Town (Afrique du Sud)',
    'Paroisse de Lyon (France)',
    'Paroisse de Shiweca (Angola)',
    'Paroisse de Hoje-Ye-Henda (Angola)',
    'Section autonome Oracle (Kongo Central)',
    'Paroisse du 01 Mars (Kongo Central)',
    'Paroisse de Mangengenge (Kinshasa)',
    'Paroisse de KCC (Angola)',
    'Section autonome de Bakuma (Kinshasa)',
    'Paroisse de Masina (Kinshasa)',
    'Paroisse de Forakam (Angola)',
    'Paroisse de Kimfuta (Kinshasa)',
    'Paroisse de Johannesburg (Afrique du Sud)',
    'Paroisse de Lukula (Kongo Central)',
    'Paroisse de Lufu/Frontière (Kongo Central)',
    'Paroisse Loma (Kongo Central)',
    'Paroisse de Kin Mvuete (Kongo Central)',
    'Paroisse Oracle du 15 Avril 2003 (Congo-Brazzaville)',
    'Paroisse de Gika (Angola)',
    'Paroisse Boma 1 (Kongo Central)',
    'Paroisse de Pika Pende (Kongo Central)',
    'Paroisse de Kikundu (Angola)',
    'Paroisse de Tshela (Kongo Central)',
    'Paroisse de Nsele (Kinshasa)',
    'Paroisse de Mbanza Congo (Angola)',
    'Paroisse Mont-Kamba (Congo-Brazzaville)',
    'Paroisse de Boa Esperança (Angola)',
    'Paroisse de Nlemba (Kongo Central)',
    'Paroisse de Povo Grande (Angola)',
    'Paroisse de Lufu Toto (Kongo Central)',
    'Paroisse Kiveka (Kongo Central)',
    'Paroisse de 1 Março 1930 (Angola)',
    'Paroisse de Ngola Kiluange (Angola)',
    'Paroisse de Culotte (Congo-Brazzaville)',
    'Paroisse de Loutete (Congo-Brazzaville)',
    'Paroisse de 8 de Março (Angola)',
    'Paroisse de Kimbenza (Kongo Central)',
    'Paroisse de 1 Março 2020 (Angola)',
    'Paroisse de Panguila (Angola)',
    'Paroisse de Monte Matangi (Angola)',
    'Section autonome Kuakua (Kongo Central)',
    'Paroisse Mbanga (Kongo Central)',
    'Paroisse Délivrance (Kongo Central)',
    'Paroisse de Kiniati (Kongo Central)',
    'Paroisse Nsanda (Kongo Central)',
    'Paroisse de Perofeta Dizolele (Angola)',
    'Section autonome 8 Mars/Inkisi (Kongo Central)',
    'Paroisse de Sequele (Angola)',
    'Section autonome Nkenge (Kongo Central)',
    'Paroisse Nkandu (Kongo Central)',
    'Paroisse de Kakongo (Kongo Central)',
    'Paroisse de Santa Convocação (Angola)',
    'Extension Gabon (Gabon)',
    'Paroisse Kimuaka (Kongo Central)',
    'Paroisse de Buku Zau (Angola)',
    'Paroisse de Ngidinga (Kongo Central)',
    'Paroisse de Makaba (Kongo Central)',
    'Paroisse de Cuimba (Angola)',
    'Paroisse Patu (Kongo Central)',
    'Paroisse de Dundu (Angola)',
    'Section autonome de Nkiende (Kongo Central)',
    'EBNM Kikwiti (Kwilu)',
    'Section autonome Seke Banza (Kongo Central)',
    'Section autonome 1er Mars/Nlemba (Kongo Central)',
    'Paroisse de Manteke (Kongo Central)',
    'Paroisse de Luozi (Kongo Central)',
    'Paroisse de Namibe (Angola)',
    'Paroisse de Makela do Zombo (Angola)',
    'Section autonome KCC (Muanda) (Kongo Central)',
    'Paroisse de Oraculo 15 Abril (Angola)',
    'Paroisse Luanika (Kongo Central)',
    'Section autonome Seke Nguvu (Kongo Central)',
    'Section autonome Nkanzi (Kongo Central)',
    'Paroisse de Lukunga (Kinshasa)',
    'Paroisse de Kikunzo (Angola)',
    'Paroisse de Huambo (Angola)',
    'Paroisse de Malange (Angola)',
    'Paroisse de Mucondo (Angola)',
    'Paroisse de Uige (Angola)',
    'Paroisse de Kibaxi (Angola)',
    'Section autonome Tsumba Kituti (Kongo Central)',
    'E.P Ngidinga (Kongo Central)',
    'Paroisse de Sumbe (Angola)',
    'Section autonome Dimebeko (Congo-Brazzaville)',
    'Section autonome Nkoumbi (Congo-Brazzaville)',
    'Section autonome Nkoumbi II (Congo-Brazzaville)'
  ]::text[])
$$;

-- Contrôles à l'enregistrement (remplace la version des feux d'artifice, qui est gardée).
create or replace function public.game_score_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.created_at := now();
  new.player_name := trim(regexp_replace(new.player_name, '\s+', ' ', 'g'));
  new.parish := trim(regexp_replace(new.parish, '\s+', ' ', 'g'));
  if (select count(*) from game_scores where created_at > now() - interval '1 minute') >= 120 then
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
  -- Duel des paroisses : 10 questions, chaque bonne réponse vaut 10 à 20 points.
  if new.game = 'duel-paroisses' then
    if not public.is_official_parish(new.parish) then
      raise exception 'Choisissez votre paroisse dans la liste officielle';
    end if;
    if new.hits is null or new.best_combo is null
       or new.hits < 1 or new.hits > 10
       or new.best_combo > new.hits
       or new.score < new.hits * 10
       or new.score > new.hits * 20
       or new.level <> 1 then
      raise exception 'Score impossible pour ce jeu';
    end if;
    if exists (select 1 from game_scores s where s.game = 'duel-paroisses'
               and lower(s.player_name) = lower(new.player_name) and s.parish = new.parish
               and s.created_at > now() - interval '20 seconds') then
      raise exception 'Une partie à la fois, réessayez dans quelques secondes';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists game_scores_before_insert on public.game_scores;
create trigger game_scores_before_insert before insert on public.game_scores for each row execute function public.game_score_before_insert();

-- Classement des paroisses : meilleur score de chaque joueur, additionné par paroisse.
create or replace function public.parish_duel_ranking(p_limit integer default 10)
returns table (parish text, total integer, players integer, best integer)
language sql stable security definer set search_path = public as $$
  select t.parish, sum(t.score)::integer as total, count(*)::integer as players, max(t.score)::integer as best
  from (
    select distinct on (lower(s.player_name), s.parish) s.parish, s.score
    from game_scores s
    where s.game = 'duel-paroisses' and public.is_official_parish(s.parish)
    order by lower(s.player_name), s.parish, s.score desc
  ) t
  group by t.parish
  order by total desc, players desc, t.parish asc
  limit least(greatest(coalesce(p_limit, 10), 1), 200)
$$;
grant execute on function public.parish_duel_ranking(integer) to anon, authenticated;
