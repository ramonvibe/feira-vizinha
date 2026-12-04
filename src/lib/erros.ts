// Traduz erros do Supabase para uma frase simples: o problema e o que fazer.

function textoDe(erro: unknown): string {
  if (typeof erro === 'string') return erro
  if (erro && typeof erro === 'object' && 'message' in erro) return String((erro as { message: unknown }).message)
  return ''
}

export function traduzirErro(erro: unknown): string {
  const t = textoDe(erro).toLowerCase()
  if (t.includes('invalid login credentials')) return 'E-mail ou senha errados. Confira e tente de novo.'
  if (t.includes('already registered') || t.includes('already been registered'))
    return 'Esse e-mail já tem conta. Use a aba "Entrar".'
  if (t.includes('at least') && t.includes('password')) return 'A senha é curta. Use pelo menos 6 caracteres.'
  if (t.includes('email not confirmed')) return 'Falta confirmar o e-mail. Abra o link que enviamos e entre de novo.'
  if (t.includes('email') && (t.includes('invalid') || t.includes('validate')))
    return 'O e-mail não parece certo. Confira e escreva de novo.'
  if (t.includes('rate limit') || t.includes('too many')) return 'Muitas tentativas. Espere um minuto e tente de novo.'
  if (t.includes('failed to fetch') || t.includes('network') || t.includes('load failed'))
    return 'Sem internet agora. Confira a conexão e tente de novo.'
  if (t.includes('row-level security') || t.includes('jwt')) return 'Sua sessão acabou. Entre de novo.'
  return 'Algo deu errado. Tente de novo em instantes.'
}
