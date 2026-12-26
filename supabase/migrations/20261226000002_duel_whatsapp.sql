-- Numéro WhatsApp des joueurs (duel des paroisses, aventure du messager), visible seulement par l'administration.
create table if not exists public.game_contacts (game text not null, player_key text not null, player_name text not null, parish text not null, whatsapp text not null check (whatsapp ~ '^\+[0-9]{7,15}$'), updated_at timestamptz not null default now(), primary key (game, player_key));
alter table public.game_contacts enable row level security;
drop policy if exists "admin" on public.game_contacts;
create policy "admin" on public.game_contacts for select using (public.has_permission('members.read_private'));
grant select on public.game_contacts to authenticated;
create or replace function public.save_game_contact(p_game text, p_name text, p_parish text, p_whatsapp text) returns void language sql security definer set search_path = public as $$
  insert into game_contacts values (p_game, lower(trim(p_name)) || '|' || lower(trim(p_parish)), left(trim(p_name), 60), left(trim(p_parish), 160), p_whatsapp, now())
  on conflict (game, player_key) do update set whatsapp = excluded.whatsapp, updated_at = now()
$$;
grant execute on function public.save_game_contact(text, text, text, text) to anon, authenticated;
