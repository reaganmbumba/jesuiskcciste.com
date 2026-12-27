-- =====================================================================
-- Recensement rapide des membres du groupe WhatsApp (/recensement-whatsapp).
-- Chaque personne choisit sa paroisse dans la liste officielle, écrit son
-- nom, choisit son sexe et donne son numéro WhatsApp (avec l'indicatif du pays). L'administration voit les chiffres
-- par paroisse (hommes / femmes) dans /admin/recensement-whatsapp.
--
-- Écriture : uniquement par la fonction submit_whatsapp_census (sans compte).
-- Lecture des noms : seulement l'administration (permission members.read_private).
-- Le public ne voit que le nombre total de personnes recensées.
-- Peut être recollé sans risque.
-- =====================================================================

create table if not exists public.whatsapp_census (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 80),
  parish text not null check (char_length(trim(parish)) between 2 and 160),
  sex text not null check (sex in ('M', 'F')),
  -- Numéro WhatsApp au format international : +243812345678.
  whatsapp text check (whatsapp is null or whatsapp ~ '^\+[0-9]{7,15}$'),
  -- Nom + paroisse normalisés : la même personne n'est comptée qu'une fois.
  name_key text not null,
  -- Permet de corriger son inscription depuis le même téléphone, sans compte.
  edit_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Si la table existait déjà sans le numéro.
alter table public.whatsapp_census add column if not exists whatsapp text check (whatsapp is null or whatsapp ~ '^\+[0-9]{7,15}$');

create unique index if not exists whatsapp_census_key_idx on public.whatsapp_census(name_key);
create unique index if not exists whatsapp_census_token_idx on public.whatsapp_census(edit_token);
create index if not exists whatsapp_census_parish_idx on public.whatsapp_census(parish);

alter table public.whatsapp_census enable row level security;
alter table public.whatsapp_census force row level security;

drop policy if exists "lecture administration" on public.whatsapp_census;
create policy "lecture administration" on public.whatsapp_census for select using (public.has_permission('members.read_private'));
drop policy if exists "suppression administration" on public.whatsapp_census;
create policy "suppression administration" on public.whatsapp_census for delete using (public.has_permission('members.read_private'));
revoke all on public.whatsapp_census from anon;
grant select, delete on public.whatsapp_census to authenticated;

drop trigger if exists whatsapp_census_updated on public.whatsapp_census;
create trigger whatsapp_census_updated before update on public.whatsapp_census for each row execute function public.set_updated_at();

-- « Mbumba  Reagan » et « mbumba reagan » donnent la même clé.
create or replace function public.whatsapp_census_key(p_name text, p_parish text) returns text language sql immutable as $$
  select lower(regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g')) || '|' || lower(trim(coalesce(p_parish, '')))
$$;

-- Inscription ou correction. Renvoie {"status": "created" | "updated" | "duplicate", "token": …}
drop function if exists public.submit_whatsapp_census(text, text, text, uuid);
create or replace function public.submit_whatsapp_census(p_name text, p_parish text, p_sex text, p_whatsapp text default null, p_token uuid default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_name text := left(regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'), 80);
  v_parish text := left(trim(coalesce(p_parish, '')), 160);
  v_phone text := regexp_replace(coalesce(p_whatsapp, ''), '[^0-9+]', '', 'g');
  v_key text;
  v_row public.whatsapp_census;
begin
  if char_length(v_name) < 2 then raise exception 'Écrivez votre nom.'; end if;
  if char_length(v_parish) < 2 then raise exception 'Choisissez votre paroisse.'; end if;
  if p_sex is null or p_sex not in ('M', 'F') then raise exception 'Choisissez Homme ou Femme.'; end if;
  if v_phone = '' then v_phone := null;
  elsif v_phone !~ '^\+[0-9]{7,15}$' then raise exception 'Numéro WhatsApp incomplet : choisissez l''indicatif du pays puis écrivez le numéro.';
  end if;
  v_key := public.whatsapp_census_key(v_name, v_parish);

  if p_token is not null then
    if exists (select 1 from public.whatsapp_census where name_key = v_key and edit_token <> p_token) then
      return jsonb_build_object('status', 'duplicate');
    end if;
    update public.whatsapp_census set name = v_name, parish = v_parish, sex = p_sex, whatsapp = coalesce(v_phone, whatsapp), name_key = v_key
    where edit_token = p_token returning * into v_row;
    if found then return jsonb_build_object('status', 'updated', 'token', v_row.edit_token); end if;
  end if;

  if exists (select 1 from public.whatsapp_census where name_key = v_key) then
    return jsonb_build_object('status', 'duplicate');
  end if;

  insert into public.whatsapp_census (name, parish, sex, whatsapp, name_key) values (v_name, v_parish, p_sex, v_phone, v_key)
  returning * into v_row;
  return jsonb_build_object('status', 'created', 'token', v_row.edit_token);
end $$;
revoke all on function public.submit_whatsapp_census(text, text, text, text, uuid) from public;
grant execute on function public.submit_whatsapp_census(text, text, text, text, uuid) to anon, authenticated;

-- Relire sa propre inscription (pour la corriger) avec le jeton gardé sur le téléphone.
create or replace function public.get_whatsapp_census_entry(p_token uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', name, 'parish', parish, 'sex', sex, 'whatsapp', whatsapp) from public.whatsapp_census where edit_token = p_token
$$;
revoke all on function public.get_whatsapp_census_entry(uuid) from public;
grant execute on function public.get_whatsapp_census_entry(uuid) to anon, authenticated;

-- Total public, sans aucun nom.
create or replace function public.whatsapp_census_total()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('people', count(*), 'parishes', count(distinct parish)) from public.whatsapp_census
$$;
revoke all on function public.whatsapp_census_total() from public;
grant execute on function public.whatsapp_census_total() to anon, authenticated;

notify pgrst, 'reload schema';
