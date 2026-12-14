// Gera o SQL das escalas do ministério para um período.
//
// Uso:  node scripts/generate-schedules.mjs 2026-12-12 2027-12-31
// Saída: supabase/schedules/escalas_<início>_<fim>.sql (rodar no SQL Editor do Supabase)
//
// ATENÇÃO: o SQL SUBSTITUI o período: apaga todos os eventos entre as duas datas (inclusive
// os criados/editados à mão) e insere os gerados. Rode uma vez e depois edite pelo sistema.
//
// Os rodízios (bandas e equipes) são calculados desde 01/12/2026, então o resultado de uma data
// não depende da data de início escolhida. O rodízio das bandas principais precisa bater com
// src/features/schedules/rotation.ts.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// ---------------------------------------------------------------------------
// Bandas
// ---------------------------------------------------------------------------

/** Bandas principais, na ordem do rodízio semanal (segunda a domingo). */
const MAIN_BANDS = ['Banda 01 (Vermelha)', 'Banda 02 (Amarela)', 'Banda 03 (Roxa)', 'Banda 04 (Azul)']
/** Referência: a semana de 07/12/2026 a 13/12/2026 é da Banda 03. */
const ANCHOR_MONDAY = '2026-12-07'
const ANCHOR_BAND = 2 // índice em MAIN_BANDS

const HOMENS = 'Banda de Homens (Laranja)'
const TEENS = 'Banda Teens (Rosa)'
const AVALANCHE = 'Banda Avalanche (Branca)'
const ORACAO = 'Oração dos Homens'
const PARANAVAI = 'Paranavaí'
const INFANTIL = 'Ministério Infantil'
const KIDS = 'Culto Kids'

// ---------------------------------------------------------------------------
// Datas especiais
// ---------------------------------------------------------------------------

/** Sem o culto da noite (quinta 19h30 / sábado 18h). Oração, passagem de som e domingos seguem. */
const NO_EVENING_SERVICE = new Set(['2026-12-19', '2026-12-24', '2026-12-26', '2027-01-02'])

/** Eventos extras (banda null = banda da semana). */
const SPECIAL_EVENTS = {
  // Semana do Natal: passagem de som na terça, culto de Natal na quarta
  '2026-12-22': [
    { title: 'Passagem de Som', start: '18:30', end: '20:00', front: null, noArrival: true },
  ],
  '2026-12-23': [{ title: 'Culto de Natal', start: '19:30', end: null, front: null }],
  '2026-12-31': [{ title: 'Culto de Ano Novo', start: '18:00', end: null, front: null }],
}

/** Dias sem passagem de som (ex.: quarta com culto especial). */
const NO_SOUNDCHECK = new Set(['2026-12-23'])

/** Em janeiro de 2027: toda quinta é Culto Avalanche e todo sábado é Culto Teens. */
const isJanuary2027 = (date) => date.startsWith('2027-01')

// ---------------------------------------------------------------------------
// Equipes em rodízio (equipe própria em cada evento)
// ---------------------------------------------------------------------------

// Os nomes reais ficam em schedule-teams.local.mjs, fora do Git. Sem ele, usa o modelo fictício.
const here = dirname(fileURLToPath(import.meta.url))
const teamsFile = existsSync(join(here, 'schedule-teams.local.mjs'))
  ? './schedule-teams.local.mjs'
  : './schedule-teams.example.mjs'
const {
  ORACAO_TEAMS,
  ORACAO_OVERRIDES,
  ORACAO_ANCHOR,
  PARANAVAI_TEAMS,
  PARANAVAI_OVERRIDES,
  PARANAVAI_ANCHOR,
  INFANTIL_TEAMS,
  INFANTIL_ANCHOR,
} = await import(teamsFile)
if (teamsFile.includes('example')) {
  console.warn('Aviso: usando nomes fictícios (scripts/schedule-teams.example.mjs).')
}

/** Rodízio: a cada evento elegível a partir da âncora, passa para a próxima equipe. */
function rotation(teams, anchor, overrides = {}) {
  let next = anchor.index
  return (date) => {
    if (overrides[date]) return overrides[date]
    if (date < anchor.date) return null // antes da âncora: equipe da banda/frente
    return teams[next++ % teams.length]
  }
}

// ---------------------------------------------------------------------------
// Regras da semana
// ---------------------------------------------------------------------------

/** Eventos de um dia. front null = banda da semana; team = equipe própria do evento. */
function eventsFor(date, weekday, nth, teams) {
  const events = []
  const add = (title, start, end, front, extra = {}) =>
    events.push({ title, start, end, front, ...extra })
  const evening = !NO_EVENING_SERVICE.has(date)

  // Quarta: passagem de som da banda da semana (sem horário de chegada antecipado)
  if (weekday === 3 && !NO_SOUNDCHECK.has(date)) {
    add('Passagem de Som', '18:30', '20:00', null, { noArrival: true })
  }

  // Quinta 19h30
  if (weekday === 4 && evening) {
    if (isJanuary2027(date)) add('Culto Avalanche', '19:30', null, AVALANCHE)
    else if (nth === 1) add('Culto de Homens', '19:30', null, HOMENS)
    else if (nth === 2) add('Culto de Casais', '19:30', null, null)
    else if (nth === 3) add('Culto de Mulheres', '19:30', null, null)
    else if (nth === 4) add('Recrie', '19:30', null, null)
  }

  if (weekday === 6) {
    // Manhã: oração dos homens; no 3º sábado o Culto dos Homens a substitui
    if (nth === 3) add('Culto dos Homens', '06:00', '08:00', HOMENS)
    else add('Oração dos Homens', '06:30', '08:00', ORACAO, { team: teams.oracao(date) })

    // 18h
    if (evening) {
      if (isJanuary2027(date)) add('Culto Teens', '18:00', null, TEENS)
      else if (nth === 1 || nth === 3) add('Culto Teens', '18:00', null, TEENS)
      else if (nth === 2 || nth === 4) add('Culto Avalanche', '18:00', null, AVALANCHE)
      else add('Culto de Sábado', '18:00', null, null)
    }
  }

  if (weekday === 0) {
    add('Culto Domingo Manhã', '09:30', null, null)
    add('Paranavaí', '16:00', '21:00', PARANAVAI, { team: teams.paranavai(date) })
    add('Culto Domingo Noite', '18:00', null, null)
    if (nth === 1) add('Culto Kids', '18:00', null, KIDS)
    else add('Ministério Infantil', '18:00', null, INFANTIL, { team: teams.infantil(date) })
  }

  for (const { title, start, end, front, ...extra } of SPECIAL_EVENTS[date] ?? []) {
    add(title, start, end, front, extra)
  }

  return events.sort((a, b) => a.start.localeCompare(b.start))
}

// ---------------------------------------------------------------------------
// Datas (em UTC, para não sofrer com fuso/horário de verão)
// ---------------------------------------------------------------------------

const DAY = 86_400_000
const parse = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
const toIso = (date) => date.toISOString().slice(0, 10)

function weekBand(date) {
  const monday = new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * DAY)
  const weeks = Math.round((monday.getTime() - parse(ANCHOR_MONDAY).getTime()) / (7 * DAY))
  return MAIN_BANDS[(((ANCHOR_BAND + weeks) % 4) + 4) % 4]
}

/** 'HH:MM' menos 1 hora */
function oneHourBefore(time) {
  const [h, m] = time.split(':').map(Number)
  const total = (h * 60 + m - 60 + 24 * 60) % (24 * 60)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

// ---------------------------------------------------------------------------
// Geração
// ---------------------------------------------------------------------------

const ROTATION_START = '2026-12-01'
const [from, to] = process.argv.slice(2)
if (!/^\d{4}-\d{2}-\d{2}$/.test(from ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(to ?? '')) {
  console.error('Uso: node scripts/generate-schedules.mjs AAAA-MM-DD AAAA-MM-DD')
  process.exit(1)
}

const teams = {
  oracao: rotation(ORACAO_TEAMS, ORACAO_ANCHOR, ORACAO_OVERRIDES),
  paranavai: rotation(PARANAVAI_TEAMS, PARANAVAI_ANCHOR, PARANAVAI_OVERRIDES),
  infantil: rotation(INFANTIL_TEAMS, INFANTIL_ANCHOR),
}

const rows = []
for (let t = parse(ROTATION_START).getTime(); t <= parse(to).getTime(); t += DAY) {
  const date = new Date(t)
  const iso = toIso(date)
  const nth = Math.ceil(date.getUTCDate() / 7)
  const events = eventsFor(iso, date.getUTCDay(), nth, teams) // sempre, para avançar os rodízios
  if (iso < from) continue
  for (const e of events) {
    rows.push({
      id: crypto.randomUUID(),
      date: iso,
      start: e.start,
      end: e.end,
      arrival: e.noArrival ? null : oneHourBefore(e.start),
      title: e.title,
      front: e.front ?? weekBand(date),
      team: e.team ?? null,
    })
  }
}

// ---------------------------------------------------------------------------
// SQL
// ---------------------------------------------------------------------------

const q = (value) => (value === null ? 'null' : `'${String(value).replaceAll("'", "''")}'`)
const fronts = [...new Set(rows.map((r) => r.front))]
const assignments = rows.flatMap((r) =>
  (r.team ?? []).map(([member, role]) => ({ id: r.id, front: r.front, role, member })),
)
const memberNames = [...new Set(assignments.map((a) => a.member))]
const frontRoles = [...new Set(assignments.map((a) => `${a.front}|${a.role}`))]

const sql = `-- Escalas de ${from} a ${to}: ${rows.length} eventos, ${assignments.length} vínculos de equipe
-- Gerado por: node scripts/generate-schedules.mjs ${from} ${to}
--
-- ATENÇÃO: substitui o período. Apaga TODOS os eventos de ${from} a ${to} e insere estes.

begin;

-- 1. Confere se frentes, funções e pessoas existem (se algo faltar, nada é alterado)
do $$
declare
  missing text;
begin
  select string_agg(n, ', ') into missing
  from unnest(array[${fronts.map(q).join(', ')}]) as n
  where not exists (select 1 from public.ministry_fronts f where f.name = n);
  if missing is not null then raise exception 'Frentes não encontradas: %', missing; end if;

  select string_agg(n, ', ') into missing
  from unnest(array[${memberNames.map(q).join(', ')}]) as n
  where not exists (select 1 from public.members m where m.full_name = n);
  if missing is not null then raise exception 'Membros não encontrados: %', missing; end if;

  select string_agg(n, ', ') into missing
  from unnest(array[${frontRoles.map(q).join(', ')}]) as n
  where not exists (
    select 1 from public.ministry_roles r
    join public.ministry_fronts f on f.id = r.front_id
    where f.name = split_part(n, '|', 1) and r.name = split_part(n, '|', 2)
  );
  if missing is not null then raise exception 'Funções não encontradas: %', missing; end if;
end $$;

-- 2. Limpa o período
delete from public.schedules where event_date between '${from}' and '${to}';

-- 3. Eventos
insert into public.schedules
  (id, event_date, event_time, end_time, arrival_time, title, front_id, status, custom_roster)
select v.id::uuid, v.event_date::date, v.event_time::time, v.end_time::time, v.arrival_time::time,
       v.title, f.id, 'published', v.custom_roster
from (values
${rows
  .map(
    (r) =>
      `  (${[r.id, r.date, r.start, r.end, r.arrival, r.title, r.front].map(q).join(', ')}, ${r.team ? 'true' : 'false'})`,
  )
  .join(',\n')}
) as v(id, event_date, event_time, end_time, arrival_time, title, front_name, custom_roster)
join public.ministry_fronts f on f.name = v.front_name;

-- 4. Equipes próprias (Oração dos Homens, Paranavaí, Ministério Infantil)
insert into public.schedule_assignments (schedule_id, role_id, member_id)
select v.schedule_id::uuid, r.id, m.id
from (values
${assignments.map((a) => `  (${[a.id, a.front, a.role, a.member].map(q).join(', ')})`).join(',\n')}
) as v(schedule_id, front_name, role_name, member_name)
join public.ministry_fronts f on f.name = v.front_name
join public.ministry_roles r on r.front_id = f.id and r.name = v.role_name
join public.members m on m.full_name = v.member_name;

commit;
`

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'supabase', 'schedules', `escalas_${from}_${to}.sql`)
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, sql)

// Resumo para conferência
const byMonth = {}
for (const r of rows) byMonth[r.date.slice(0, 7)] = (byMonth[r.date.slice(0, 7)] ?? 0) + 1
console.log(`${rows.length} eventos, ${assignments.length} vínculos de equipe → ${out}`)
console.log(Object.entries(byMonth).map(([m, n]) => `${m}: ${n}`).join(' | '))
