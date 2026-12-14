/** Minúsculas e sem acentos, para buscas ("José" encontra "jose"). */
export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/**
 * Busca por palavras: todas as palavras digitadas aparecem no texto, em qualquer ordem.
 * "matheus braga" encontra "Matheus Henrique Braga" (e "braga" encontra o apelido "Braga").
 */
export function matchesSearch(text: string, term: string): boolean {
  const words = normalize(term).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const haystack = normalize(text)
  return words.every((word) => haystack.includes(word))
}
