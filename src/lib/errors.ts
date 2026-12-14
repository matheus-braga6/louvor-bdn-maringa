type ErrorLike = { message?: string; code?: string }

/** Converte erros do Supabase/Postgres em mensagens legíveis em português. */
export function getErrorMessage(error: unknown): string {
  if (!error) return 'Erro desconhecido.'
  const err = error as ErrorLike

  switch (err.code) {
    case '23505':
      return 'Já existe um registro com esses dados.'
    case '23503':
      return 'Este registro está em uso (por exemplo, em uma escala) e não pode ser excluído.'
    case '42501':
      return 'Você não tem permissão para esta ação.'
    case '23514':
      return 'Algum dado não passou na validação. Confira os horários (o fim deve ser depois do início) e a data.'
    case 'invalid_credentials':
      return 'E-mail ou senha inválidos.'
  }

  if (err.message === 'Invalid login credentials') return 'E-mail ou senha inválidos.'
  if (err.message?.includes('Failed to fetch')) {
    return 'Não foi possível conectar ao servidor. Verifique sua conexão.'
  }
  return err.message || 'Erro desconhecido.'
}
