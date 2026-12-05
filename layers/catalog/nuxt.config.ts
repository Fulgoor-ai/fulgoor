// Fragrância: o que é um perfume. Não conhece kit nem conversa.
// Dependências explícitas (ver regra em .claude/skills/nuxt-architecture).
export default defineNuxtConfig({
  extends: ['../base'],
  components: [{ path: new URL('./app/components', import.meta.url).pathname, prefix: 'Catalog' }],
  alias: {
    // Tipos/contratos do contexto: import type { X } from '#catalog/types/...'
    '#catalog': new URL('./shared', import.meta.url).pathname,
  },
})
