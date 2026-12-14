-- =====================================================================
-- Configuração da agenda do estúdio (linha única)
--
-- reset_weekday / reset_time: momento da semana em que a agenda volta aos
-- horários fixos. Depois do reset, a página passa a mostrar a próxima semana
-- (segunda a domingo). Padrão: domingo 23:59:59.
-- =====================================================================

create table public.studio_settings (
  id             boolean primary key default true check (id), -- garante uma única linha
  reset_weekday  smallint not null default 7 check (reset_weekday between 1 and 7), -- 1 = segunda ... 7 = domingo
  reset_time     time not null default '23:59:59',
  updated_at     timestamptz not null default now()
);

create trigger studio_settings_set_updated_at
before update on public.studio_settings
for each row execute function public.set_updated_at();

insert into public.studio_settings default values;

grant select on public.studio_settings to anon;
grant select, update on public.studio_settings to authenticated;

alter table public.studio_settings enable row level security;

create policy "admin: acesso total" on public.studio_settings
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "público: ler configuração do estúdio" on public.studio_settings
  for select to anon using (true);
