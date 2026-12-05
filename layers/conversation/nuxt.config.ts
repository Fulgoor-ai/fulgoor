// A experiência conversacional. Pode usar catalog, kit e base.
// Dependências explícitas (ver regra em .claude/skills/nuxt-architecture).
export default defineNuxtConfig({
  extends: ['../catalog', '../kit'],
  components: [{ path: new URL('./app/components', import.meta.url).pathname, prefix: 'Conversation' }],
  alias: {
    // Tipos/contratos do contexto: import type { X } from '#conversation/types/...'
    '#conversation': new URL('./shared', import.meta.url).pathname,
  },
})
