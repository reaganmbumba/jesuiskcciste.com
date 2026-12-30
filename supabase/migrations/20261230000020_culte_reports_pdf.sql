-- Comptes rendus des cultes : le PDF du rapport (fait à l'envoi) est déposé
-- avec les photos, sous <uuid du rapport>/rapport.pdf, pour que
-- l'administration l'ouvre directement.
update storage.buckets
  set file_size_limit = 15728640, allowed_mime_types = array['image/jpeg', 'application/pdf']
  where id = 'culte-reports';

drop policy if exists "culte-reports dépôt" on storage.objects;
create policy "culte-reports dépôt" on storage.objects for insert to anon, authenticated with check (
  bucket_id = 'culte-reports'
  and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/((0[1-9]|10)\.jpg|rapport\.pdf)$');
