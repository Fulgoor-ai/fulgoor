// Kit de decants, carrinho, crédito. Não conhece conversa.
// Dependências explícitas (ver regra em .claude/skills/nuxt-architecture).
export default defineNuxtConfig({
  extends: ['../catalog'],
  components: [{ path: new URL('./app/components', import.meta.url).pathname, prefix: 'Kit' }],
  alias: {
    // Tipos/contratos do contexto: import type { X } from '#kit/types/...'
    '#kit': new URL('./shared', import.meta.url).pathname,
  },
})
