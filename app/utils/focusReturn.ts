// Foco ao voltar do detalhe (conversational-ux, "Acessibilidade"): quem abriu o perfume
// recebe o foco de volta. Qualquer elemento que abre outra tela se marca com
// `data-focus-return="<chave estável>"`; aqui só lemos essa marca.
const ATTR = 'data-focus-return'

interface Opener {
  /** Rota de onde a pessoa saiu. */
  path: string
  key: string
}

let opener: Opener | null = null

/** Chame ao sair de uma rota: guarda a marca do elemento focado, se houver. */
export function rememberOpener(fromPath: string, active: Element | null = document.activeElement): void {
  const key = active?.closest(`[${ATTR}]`)?.getAttribute(ATTR)
  opener = key ? { path: fromPath, key } : null
}

/** Chame ao chegar numa rota: se é a de onde saímos, devolve o foco (com tentativas, a tela pode carregar aos poucos). */
export function restoreOpener(toPath: string, waitMs = 2000): void {
  const target = opener
  if (!target || target.path !== toPath) return
  opener = null

  const deadline = Date.now() + waitMs
  const tryFocus = () => {
    const holder = [...document.querySelectorAll(`[${ATTR}]`)].find(el => el.getAttribute(ATTR) === target.key)
    const control = holder?.matches('button, a[href]') ? holder : holder?.querySelector('button, a[href]')
    if (control instanceof HTMLElement) {
      control.focus()
      return
    }
    if (Date.now() < deadline) requestAnimationFrame(tryFocus)
  }
  tryFocus()
}

/** Só para testes. */
export const _resetFocusReturn = () => {
  opener = null
}
