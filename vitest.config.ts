import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { defineVitestProject } from '@nuxt/test-utils/config'

// *.test.ts       → unitário puro, ambiente node (rápido)
// *.nuxt.test.ts  → componentes/composables com runtime Nuxt (happy-dom)
export default defineConfig({
  test: {
    projects: [
      {
        // Aliases de contrato (mesmos dos nuxt.config.ts das layers) para teste puro.
        resolve: {
          alias: {
            '#catalog': fileURLToPath(new URL('./layers/catalog/shared', import.meta.url)),
            '#kit': fileURLToPath(new URL('./layers/kit/shared', import.meta.url)),
            '#conversation': fileURLToPath(new URL('./layers/conversation/shared', import.meta.url)),
          },
        },
        test: {
          name: 'unit',
          include: ['{app,layers}/**/*.test.ts'],
          exclude: ['**/*.nuxt.test.ts', '**/node_modules/**'],
          environment: 'node',
        },
      },
      await defineVitestProject({
        test: {
          name: 'nuxt',
          include: ['{app,layers}/**/*.nuxt.test.ts'],
          environment: 'nuxt',
        },
      }),
    ],
  },
})
