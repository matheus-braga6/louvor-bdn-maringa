// Modelo das equipes em rodízio usadas por scripts/generate-schedules.mjs (nomes FICTÍCIOS).
// Para usar de verdade: copie para scripts/schedule-teams.local.mjs (fora do Git) e troque
// pelos nomes completos exatamente como estão no cadastro de membros.

/** Pessoa (nome completo no cadastro) e as funções dela no evento. */
const p = (fullName, ...roles) => roles.map((role) => [fullName, role])
const team = (...people) => people.flat()

// Oração dos Homens: um por sábado, pulando o 3º sábado (Culto dos Homens).
export const ORACAO_TEAMS = [
  team(p('Pessoa A', 'Voz', 'Violão')),
  team(p('Pessoa B', 'Voz', 'Violão'), p('Pessoa C', 'Cajón')),
]
export const ORACAO_OVERRIDES = {}
export const ORACAO_ANCHOR = { date: '2027-01-02', index: 0 }

// Paranavaí: todo domingo.
export const PARANAVAI_TEAMS = [
  team(p('Pessoa D', 'Voz'), p('Pessoa E', 'Violão')),
  team(p('Pessoa F', 'Voz'), p('Pessoa G', 'Voz', 'Violão'), p('Pessoa H', 'Cajón')),
]
export const PARANAVAI_OVERRIDES = {}
export const PARANAVAI_ANCHOR = { date: '2027-01-03', index: 0 }

// Ministério Infantil: domingo à noite, exceto 1º domingo (Culto Kids).
export const INFANTIL_TEAMS = [team(p('Pessoa I', 'Voz', 'Violão')), team(p('Pessoa J', 'Voz'))]
export const INFANTIL_ANCHOR = { date: '2026-12-13', index: 0 }
