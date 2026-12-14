-- =====================================================================
-- Agenda de ensaios e estúdio (semanal)
--
-- studio_defaults  horários fixos (prioridade das bandas), repetidos toda semana
-- studio_weeks     semanas alteradas manualmente (segunda-feira da semana)
-- studio_bookings  horários de uma semana alterada
--
-- Semana sem registro em studio_weeks = mostra o padrão. Assim toda semana nova
-- "reseta" sozinha para o padrão (equivalente ao reset de domingo 23h59m59s).
-- =====================================================================

create table public.studio_defaults (
  id          uuid primary key default gen_random_uuid(),
  weekday     smallint not null check (weekday between 1 and 7), -- 1 = segunda ... 7 = domingo
  start_time  time not null,
  end_time    time not null,
  title       text not null default 'Ensaio' check (length(trim(title)) > 0),
  front_id    uuid references public.ministry_fronts (id) on delete cascade,
  created_at  timestamptz not null default now(),
  check (end_time > start_time)
);

create table public.studio_weeks (
  week_start  date primary key check (extract(isodow from week_start) = 1),
  created_at  timestamptz not null default now()
);

create table public.studio_bookings (
  id            uuid primary key default gen_random_uuid(),
  week_start    date not null references public.studio_weeks (week_start) on delete cascade,
  booking_date  date not null,
  start_time    time not null,
  end_time      time not null,
  title         text not null default 'Ensaio' check (length(trim(title)) > 0),
  front_id      uuid references public.ministry_fronts (id) on delete set null,
  notes         text,
  created_at    timestamptz not null default now(),
  check (end_time > start_time),
  check (booking_date between week_start and week_start + 6)
);

create index studio_bookings_week_start_idx on public.studio_bookings (week_start);
create index studio_bookings_front_id_idx on public.studio_bookings (front_id);
create index studio_defaults_front_id_idx on public.studio_defaults (front_id);

-- Permissões: todos leem; só admins alteram
grant select on public.studio_defaults, public.studio_weeks, public.studio_bookings to anon;
grant select, insert, update, delete
  on public.studio_defaults, public.studio_weeks, public.studio_bookings to authenticated;

alter table public.studio_defaults enable row level security;
alter table public.studio_weeks    enable row level security;
alter table public.studio_bookings enable row level security;

create policy "admin: acesso total" on public.studio_defaults
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin: acesso total" on public.studio_weeks
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin: acesso total" on public.studio_bookings
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "público: ler padrão do estúdio" on public.studio_defaults
  for select to anon using (true);
create policy "público: ler semanas do estúdio" on public.studio_weeks
  for select to anon using (true);
create policy "público: ler agenda do estúdio" on public.studio_bookings
  for select to anon using (true);

-- Horários fixos de ensaio (prioridade das bandas)
insert into public.studio_defaults (weekday, start_time, end_time, title, front_id)
select d.weekday, d.start_time::time, d.end_time::time, 'Ensaio', f.id
from (values
  (1, '18:30', '20:30', 'Banda 04 (Azul)'),
  (3, '18:30', '20:00', 'Banda 02 (Amarela)'),
  (5, '18:30', '20:00', 'Banda 01 (Vermelha)'),
  (6, '08:30', '10:30', 'Banda 03 (Roxa)'),
  (6, '10:30', '12:00', 'Banda Teens (Rosa)')
) as d(weekday, start_time, end_time, front_name)
join public.ministry_fronts f on f.name = d.front_name;
