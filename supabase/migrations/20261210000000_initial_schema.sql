-- =====================================================================
-- Louvor · Bola de Neve Maringá — esquema inicial
--
-- Modelo:
--   members               membros do ministério
--   ministry_fronts       frentes (Vocal, Banda, Som, Mídia...)
--   ministry_roles        funções dentro de cada frente (Bateria, Backing vocal...)
--   member_roles          quais funções cada membro está habilitado a exercer
--   schedules             escalas (um culto/evento em uma data)
--   schedule_assignments  quem está escalado em qual função em cada escala
--   admins                usuários do Supabase Auth com acesso administrativo
--
-- Acesso:
--   * admins (usuários autenticados presentes em public.admins): leitura e escrita em tudo
--   * público (anon): lê escalas PUBLICADAS, frentes, funções e somente o nome dos membros
-- =====================================================================

-- ---------------------------------------------------------------------
-- Utilitários
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create type public.schedule_status as enum ('draft', 'published');

-- ---------------------------------------------------------------------
-- Admins
-- ---------------------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins where user_id = (select auth.uid())
  );
$$;

-- ---------------------------------------------------------------------
-- Membros
-- ---------------------------------------------------------------------
create table public.members (
  id          uuid primary key default gen_random_uuid(),
  full_name   text not null check (length(trim(full_name)) > 0),
  nickname    text,
  email       text,
  phone       text,
  birth_date  date,
  active      boolean not null default true,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index members_full_name_idx on public.members (full_name);

create trigger members_set_updated_at
before update on public.members
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Frentes e funções
-- ---------------------------------------------------------------------
create table public.ministry_fronts (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique check (length(trim(name)) > 0),
  description text,
  color       text not null default '#4338ca',
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create table public.ministry_roles (
  id          uuid primary key default gen_random_uuid(),
  front_id    uuid not null references public.ministry_fronts (id) on delete cascade,
  name        text not null check (length(trim(name)) > 0),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  unique (front_id, name)
);

create index ministry_roles_front_id_idx on public.ministry_roles (front_id);

create table public.member_roles (
  member_id   uuid not null references public.members (id) on delete cascade,
  role_id     uuid not null references public.ministry_roles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (member_id, role_id)
);

create index member_roles_role_id_idx on public.member_roles (role_id);

-- ---------------------------------------------------------------------
-- Escalas
-- ---------------------------------------------------------------------
create table public.schedules (
  id          uuid primary key default gen_random_uuid(),
  event_date  date not null,
  event_time  time,
  title       text not null check (length(trim(title)) > 0),
  notes       text,
  status      public.schedule_status not null default 'draft',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index schedules_event_date_idx on public.schedules (event_date);

create trigger schedules_set_updated_at
before update on public.schedules
for each row execute function public.set_updated_at();

-- Membros e funções usados em escalas não podem ser excluídos (on delete restrict):
-- isso preserva o histórico. Para tirar alguém de circulação, marque o membro como inativo.
create table public.schedule_assignments (
  id          uuid primary key default gen_random_uuid(),
  schedule_id uuid not null references public.schedules (id) on delete cascade,
  role_id     uuid not null references public.ministry_roles (id) on delete restrict,
  member_id   uuid not null references public.members (id) on delete restrict,
  created_at  timestamptz not null default now(),
  unique (schedule_id, role_id, member_id)
);

create index schedule_assignments_schedule_id_idx on public.schedule_assignments (schedule_id);
create index schedule_assignments_role_id_idx on public.schedule_assignments (role_id);
create index schedule_assignments_member_id_idx on public.schedule_assignments (member_id);

-- ---------------------------------------------------------------------
-- Permissões (grants)
-- ---------------------------------------------------------------------
revoke all on all tables in schema public from anon;

grant select, insert, update, delete on
  public.members,
  public.ministry_fronts,
  public.ministry_roles,
  public.member_roles,
  public.schedules,
  public.schedule_assignments
to authenticated;

grant select on public.admins to authenticated;

-- Público: escalas, frentes e funções; dos membros, apenas id e nome.
grant select on
  public.ministry_fronts,
  public.ministry_roles,
  public.schedules,
  public.schedule_assignments
to anon;

grant select (id, full_name, nickname) on public.members to anon;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.admins               enable row level security;
alter table public.members              enable row level security;
alter table public.ministry_fronts      enable row level security;
alter table public.ministry_roles       enable row level security;
alter table public.member_roles         enable row level security;
alter table public.schedules            enable row level security;
alter table public.schedule_assignments enable row level security;

-- Admins: cada usuário enxerga apenas o próprio registro.
create policy "admins: ver o próprio registro"
  on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- Acesso total para admins
create policy "admin: acesso total" on public.members
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admin: acesso total" on public.ministry_fronts
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admin: acesso total" on public.ministry_roles
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admin: acesso total" on public.member_roles
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admin: acesso total" on public.schedules
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admin: acesso total" on public.schedule_assignments
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Leitura pública (consulta de escalas sem login)
create policy "público: ler nomes" on public.members
  for select to anon using (true);

create policy "público: ler frentes" on public.ministry_fronts
  for select to anon using (true);

create policy "público: ler funções" on public.ministry_roles
  for select to anon using (true);

create policy "público: ler escalas publicadas" on public.schedules
  for select to anon using (status = 'published');

create policy "público: ler itens de escalas publicadas" on public.schedule_assignments
  for select to anon using (
    exists (
      select 1 from public.schedules s
      where s.id = schedule_id and s.status = 'published'
    )
  );
