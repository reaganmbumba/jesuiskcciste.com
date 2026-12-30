-- =====================================================================
-- La Belle Voix KCC : photo du chanteur à l'inscription.
-- Bucket public « belle-voix-photos » (photo JPEG <= 1 Mo, nom au hasard),
-- colonne photo_path et register_artist avec la photo.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('belle-voix-photos', 'belle-voix-photos', true, 1048576, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Tout visiteur dépose sa photo, uniquement sous <16 caractères>.jpg ; jamais de remplacement.
drop policy if exists "belle-voix-photos dépôt" on storage.objects;
create policy "belle-voix-photos dépôt" on storage.objects for insert to anon, authenticated with check (
  bucket_id = 'belle-voix-photos' and name ~ '^[a-z0-9]{16}\.jpg$');
drop policy if exists "belle-voix-photos suppression" on storage.objects;
create policy "belle-voix-photos suppression" on storage.objects for delete using (
  bucket_id = 'belle-voix-photos' and public.has_permission('settings.manage'));

alter table public.artist_registrations add column if not exists photo_path text not null default '';
alter table public.artist_registrations drop constraint if exists artist_registrations_photo_path_check;
alter table public.artist_registrations add constraint artist_registrations_photo_path_check
  check (photo_path = '' or photo_path ~ '^[a-z0-9]{16}\.jpg$');

drop function if exists public.register_artist(text, text, text, text);
create or replace function public.register_artist(p_name text, p_whatsapp text, p_parish text, p_song text, p_photo text) returns text
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if p_name is null or char_length(trim(p_name)) < 2 or char_length(trim(p_name)) > 60 then return 'invalid'; end if;
  if p_whatsapp is null or p_whatsapp !~ '^\+[0-9]{7,15}$' then return 'whatsapp'; end if;
  if not public.is_official_parish(p_parish) then return 'parish'; end if;
  if p_photo is null or p_photo !~ '^[a-z0-9]{16}\.jpg$' then return 'photo'; end if;
  if (select count(*) from artist_registrations where created_at > now() - interval '1 minute') > 30 then return 'busy'; end if;
  begin
    insert into artist_registrations(artist_name, whatsapp, parish, song, photo_path)
      values (regexp_replace(trim(p_name), '\s+', ' ', 'g'), p_whatsapp, p_parish, left(trim(coalesce(p_song, '')), 80), p_photo) returning id into rid;
  exception when unique_violation then
    return 'already';
  end;
  if exists (select 1 from contest_private where key = 'groupes_fermes') then return 'ok'; end if;
  return 'ok:' || public.bv_assign(rid);
end $$;
grant execute on function public.register_artist(text, text, text, text, text) to anon, authenticated;
