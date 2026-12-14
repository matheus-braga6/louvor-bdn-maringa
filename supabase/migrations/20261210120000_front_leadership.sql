-- =====================================================================
-- Líder e diretor musical (DM) por frente
--
-- Líder e DM são um "extra" de alguém que já tem função na frente
-- (ex.: na Banda 03, o baixista também é líder e DM).
-- Cada frente diz se tem líder e/ou DM (has_leader / has_music_director).
-- =====================================================================

alter table public.ministry_fronts
  add column has_leader boolean not null default true,
  add column has_music_director boolean not null default false,
  add column leader_member_id uuid references public.members (id) on delete set null,
  add column music_director_member_id uuid references public.members (id) on delete set null;

-- Frente sem o cargo não pode ter alguém nele
alter table public.ministry_fronts
  add constraint ministry_fronts_leader_check
    check (has_leader or leader_member_id is null),
  add constraint ministry_fronts_music_director_check
    check (has_music_director or music_director_member_id is null);

create index ministry_fronts_leader_member_id_idx on public.ministry_fronts (leader_member_id);
create index ministry_fronts_music_director_member_id_idx on public.ministry_fronts (music_director_member_id);

-- Configuração atual do ministério:
-- bandas completas têm líder e DM; das frentes reduzidas, só o Culto Kids tem líder.
update public.ministry_fronts
set has_music_director = true
where name in (
  'Banda 01 (Vermelha)', 'Banda 02 (Amarela)', 'Banda 03 (Roxa)', 'Banda 04 (Azul)',
  'Banda Teens (Rosa)', 'Banda Avalanche (Branca)', 'Banda de Homens (Laranja)'
);

update public.ministry_fronts
set has_leader = false
where name in ('Ministério Infantil', 'Capelania', 'Oração dos Homens', 'Paranavaí');

-- Quem deixa de ter qualquer função na frente perde o cargo de líder/DM dela.
create or replace function public.clear_front_leadership()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_front_id uuid;
begin
  select front_id into v_front_id from public.ministry_roles where id = old.role_id;
  if v_front_id is null then
    return old;
  end if;

  if not exists (
    select 1
    from public.member_roles mr
    join public.ministry_roles r on r.id = mr.role_id
    where mr.member_id = old.member_id and r.front_id = v_front_id
  ) then
    update public.ministry_fronts
      set leader_member_id = null
      where id = v_front_id and leader_member_id = old.member_id;
    update public.ministry_fronts
      set music_director_member_id = null
      where id = v_front_id and music_director_member_id = old.member_id;
  end if;

  return old;
end;
$$;

create trigger member_roles_clear_leadership
after delete on public.member_roles
for each row execute function public.clear_front_leadership();
