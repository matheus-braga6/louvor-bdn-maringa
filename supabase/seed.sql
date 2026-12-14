-- Dados iniciais: bandas/frentes do ministério e as funções de cada uma.
-- Quem ocupa cada função é definido depois, no cadastro de membros.
-- Funções vazias ficam de propósito: mostram as vagas de cada equipe.

insert into public.ministry_fronts (name, description, color, sort_order, has_leader, has_music_director) values
  -- Bandas principais: revezam a escala semanal
  ('Banda 01 (Vermelha)',       'Banda principal · escala semanal',            '#dc2626',  1, true,  true),
  ('Banda 02 (Amarela)',        'Banda principal · escala semanal',            '#eab308',  2, true,  true),
  ('Banda 03 (Roxa)',           'Banda principal · escala semanal',            '#7c3aed',  3, true,  true),
  ('Banda 04 (Azul)',           'Banda principal · escala semanal',            '#2563eb',  4, true,  true),
  -- Bandas específicas: cultos, datas e eventos específicos
  ('Banda Teens (Rosa)',        'Banda específica · cultos e eventos teens',   '#ec4899',  5, true,  true),
  ('Banda Avalanche (Branca)',  'Banda específica · cultos e eventos',         '#cbd5e1',  6, true,  true),
  ('Banda de Homens (Laranja)', 'Banda específica · cultos e eventos',         '#ea580c',  7, true,  true),
  -- Outras frentes: formação reduzida (só o Culto Kids tem líder; nenhuma tem DM)
  ('Culto Kids',                'Formação reduzida',                           '#0d9488',  8, true,  false),
  ('Ministério Infantil',       'Formação reduzida',                           '#16a34a',  9, false, false),
  ('Capelania',                 'Formação reduzida',                           '#0284c7', 10, false, false),
  ('Oração dos Homens',         'Formação reduzida',                           '#475569', 11, false, false),
  ('Paranavaí',                 'Formação reduzida',                           '#a16207', 12, false, false)
on conflict (name) do nothing;

-- Bandas completas (principais + específicas)
insert into public.ministry_roles (front_id, name, sort_order)
select f.id, r.name, r.sort_order
from public.ministry_fronts f
cross join (values
  ('Ministro',      1),
  ('Backing vocal', 2),
  ('Guitarra',      3),
  ('Violão',        4),
  ('Teclado',       5),
  ('Baixo',         6),
  ('Bateria',       7),
  ('Percussão',     8)
) as r(name, sort_order)
where f.name in (
  'Banda 01 (Vermelha)', 'Banda 02 (Amarela)', 'Banda 03 (Roxa)', 'Banda 04 (Azul)',
  'Banda Teens (Rosa)', 'Banda Avalanche (Branca)', 'Banda de Homens (Laranja)'
)
on conflict (front_id, name) do nothing;

-- Frentes de formação reduzida
insert into public.ministry_roles (front_id, name, sort_order)
select f.id, r.name, r.sort_order
from public.ministry_fronts f
cross join (values
  ('Voz',     1),
  ('Violão',  2),
  ('Cajón',   3),
  ('Bateria', 4)
) as r(name, sort_order)
where f.name in (
  'Culto Kids', 'Ministério Infantil', 'Capelania', 'Oração dos Homens', 'Paranavaí'
)
on conflict (front_id, name) do nothing;
