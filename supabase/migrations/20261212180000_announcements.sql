-- =====================================================================
-- Recados (mural de avisos da liderança)
--
-- Público vê os recados não expirados (expires_on vazio ou >= hoje).
-- Admins veem e gerenciam todos.
-- =====================================================================

create table public.announcements (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (length(trim(title)) > 0),
  body          text not null check (length(trim(body)) > 0),
  link_url      text,
  pinned        boolean not null default false,
  expires_on    date,
  published_at  timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index announcements_published_at_idx on public.announcements (published_at desc);

create trigger announcements_set_updated_at
before update on public.announcements
for each row execute function public.set_updated_at();

grant select on public.announcements to anon;
grant select, insert, update, delete on public.announcements to authenticated;

alter table public.announcements enable row level security;

create policy "admin: acesso total" on public.announcements
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "público: ler recados vigentes" on public.announcements
  for select to anon
  using (expires_on is null or expires_on >= current_date);
