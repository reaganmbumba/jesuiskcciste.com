-- =====================================================================
-- Comptes rendus des cultes (/compte-rendu) : chaque responsable envoie le
-- rapport de son culte avec ses photos. L'administration les lit dans
-- /admin/comptes-rendus. Le public ne voit rien : ni les rapports, ni les
-- photos (bucket privé, liens signés pour l'administration).
-- =====================================================================

create or replace function public.can_read_culte_reports() returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_permission('settings.manage') or public.has_permission('members.read_private');
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('culte-reports', 'culte-reports', false, 5242880, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "culte-reports lecture" on storage.objects;
create policy "culte-reports lecture" on storage.objects for select using (bucket_id = 'culte-reports' and public.can_read_culte_reports());
-- Tout visiteur dépose une photo, uniquement sous <uuid du rapport>/<01..10>.jpg ; jamais de remplacement.
drop policy if exists "culte-reports dépôt" on storage.objects;
create policy "culte-reports dépôt" on storage.objects for insert to anon, authenticated with check (
  bucket_id = 'culte-reports'
  and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(0[1-9]|10)\.jpg$');
drop policy if exists "culte-reports suppression" on storage.objects;
create policy "culte-reports suppression" on storage.objects for delete using (bucket_id = 'culte-reports' and public.can_read_culte_reports());

create table if not exists public.culte_reports (
  id uuid primary key default gen_random_uuid(),
  culte text not null default 'cloture-2026' check (char_length(culte) between 1 and 60),
  province text not null check (char_length(trim(province)) between 2 and 120),
  place text not null check (char_length(trim(place)) between 2 and 160),
  youth int not null default 0 check (youth between 0 and 100000),
  activities text[] not null default '{}' check (cardinality(activities) <= 10),
  other_activities text check (other_activities is null or char_length(other_activities) <= 1000),
  quiz_winner text check (quiz_winner is null or char_length(quiz_winner) <= 160),
  went_well text check (went_well is null or char_length(went_well) <= 2000),
  difficulties text check (difficulties is null or char_length(difficulties) <= 2000),
  suggestions text check (suggestions is null or char_length(suggestions) <= 2000),
  sender_name text not null check (char_length(trim(sender_name)) between 2 and 100),
  sender_role text not null check (char_length(trim(sender_role)) between 2 and 120),
  sender_phone text check (sender_phone is null or char_length(sender_phone) <= 40),
  photo_paths text[] not null default '{}' check (cardinality(photo_paths) <= 10),
  locale text not null default 'fr' check (locale in ('fr', 'en', 'pt')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists culte_reports_created_idx on public.culte_reports(created_at desc);

alter table public.culte_reports enable row level security;
alter table public.culte_reports force row level security;

drop policy if exists "lecture administration" on public.culte_reports;
create policy "lecture administration" on public.culte_reports for select using (public.can_read_culte_reports());
drop policy if exists "envoyer" on public.culte_reports;
create policy "envoyer" on public.culte_reports for insert to anon, authenticated with check (true);
drop policy if exists "maj administration" on public.culte_reports;
create policy "maj administration" on public.culte_reports for update using (public.can_read_culte_reports()) with check (public.can_read_culte_reports());
drop policy if exists "suppression administration" on public.culte_reports;
create policy "suppression administration" on public.culte_reports for delete using (public.can_read_culte_reports());
grant insert on public.culte_reports to anon, authenticated;
grant select, update, delete on public.culte_reports to authenticated;

-- Valeurs fixées par la base ; photos limitées au dossier du rapport ;
-- 40 rapports au plus par tranche de 10 minutes, tous envois confondus.
create or replace function public.culte_report_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.created_at := now();
  new.is_read := false;
  new.province := trim(new.province);
  new.place := trim(new.place);
  new.sender_name := trim(new.sender_name);
  new.sender_role := trim(new.sender_role);
  new.other_activities := nullif(trim(coalesce(new.other_activities, '')), '');
  new.quiz_winner := nullif(trim(coalesce(new.quiz_winner, '')), '');
  new.went_well := nullif(trim(coalesce(new.went_well, '')), '');
  new.difficulties := nullif(trim(coalesce(new.difficulties, '')), '');
  new.suggestions := nullif(trim(coalesce(new.suggestions, '')), '');
  new.sender_phone := nullif(trim(coalesce(new.sender_phone, '')), '');
  if exists (select 1 from unnest(new.photo_paths) p where p !~ ('^' || new.id::text || '/(0[1-9]|10)\.jpg$')) then
    raise exception 'Chemin de photo invalide';
  end if;
  if (select count(*) from culte_reports where created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'Beaucoup de rapports en ce moment, réessayez dans quelques minutes';
  end if;
  return new;
end $$;
drop trigger if exists culte_reports_before_insert on public.culte_reports;
create trigger culte_reports_before_insert before insert on public.culte_reports for each row execute function public.culte_report_before_insert();
