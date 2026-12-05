// Lista de interesse no painel (MIR-93): contato mascarado e exportação.
import type { InterestSignup } from '#catalog/types/admin'

/** "ana@exemplo.com" → "a***@exemplo.com" · "(11) 99999-1234" → "*******1234". */
export function maskContact(contact: string): string {
  const text = contact.trim()
  const at = text.indexOf('@')
  if (at > 0) return `${text[0]}***${text.slice(at)}`
  const digits = text.replace(/\D/g, '')
  if (digits.length >= 5) return `${'*'.repeat(digits.length - 4)}${digits.slice(-4)}`
  return `${text[0] ?? ''}***`
}

const cell = (value: string) => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)

/** CSV com contato e data de inscrição (contato completo: é uma ação explícita do operador). */
export function interestCsv(items: readonly InterestSignup[]): string {
  const rows = items.map(i => [cell(i.contact), i.createdAt].join(','))
  return ['contato,inscrito_em', ...rows].join('\n')
}
