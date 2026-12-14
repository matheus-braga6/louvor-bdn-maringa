-- =====================================================================
-- Escalas por banda/frente
--
-- Cada evento (schedules) tem uma banda/frente responsável (front_id).
-- A equipe do evento é, por padrão, a formação atual da banda (member_roles).
-- Quando a equipe de um evento é editada, custom_roster = true e as pessoas
-- passam a vir de schedule_assignments só naquele evento.
-- =====================================================================

alter table public.schedules
  add column front_id uuid references public.ministry_fronts (id) on delete restrict,
  add column end_time time,
  add column arrival_time time,
  add column custom_roster boolean not null default false;

create index schedules_front_id_idx on public.schedules (front_id);

-- Rodízio semanal das bandas principais (1 → 2 → 3 → 4)
alter table public.ministry_fronts
  add column rotation_order integer unique check (rotation_order between 1 and 4);

update public.ministry_fronts set rotation_order = 1 where name = 'Banda 01 (Vermelha)';
update public.ministry_fronts set rotation_order = 2 where name = 'Banda 02 (Amarela)';
update public.ministry_fronts set rotation_order = 3 where name = 'Banda 03 (Roxa)';
update public.ministry_fronts set rotation_order = 4 where name = 'Banda 04 (Azul)';

-- Consulta pública: mostrar a formação das bandas (quem toca o quê).
-- Continua sem expor contato: de members, o público lê só id, nome, apelido e se está ativo.
grant select on public.member_roles to anon;

create policy "público: ler formação das bandas" on public.member_roles
  for select to anon using (true);

grant select (active) on public.members to anon;
