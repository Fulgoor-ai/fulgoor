// https://nuxt.com/docs/api/configuration/nuxt-config
// Contextos de domínio vivem em layers/* (auto-registradas). Ver AGENTS.md.
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/fonts',
    '@nuxt/icon',
    '@nuxt/image',
    '@pinia/nuxt',
  ],
  devtools: { enabled: true },

  app: {
    head: {
      htmlAttrs: { lang: 'pt-BR' },
      title: 'Fulgoor',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Descubra seu próximo perfume árabe conversando.' },
      ],
    },
  },

  runtimeConfig: {
    // Chaves de provedor de IA entram aqui (privado). Nunca em `public`.
    public: {
      // Vitrine /ui só existe com a flag ligada (QA sim, produção não). NUXT_PUBLIC_SHOW_UI=true
      showUi: false,
    },
  },
  compatibilityDate: '2026-12-01',

  typescript: { strict: true },

  eslint: {
    config: { stylistic: true },
  },

  fonts: {
    families: [
      {
        name: 'Plus Jakarta Sans',
        provider: 'google',
        weights: [400, 500, 600, 700, 800],
        styles: ['normal', 'italic'],
        // O nome só aparece dentro do token --fg-font-sans, e o @nuxt/fonts
        // só injeta @font-face quando vê `font-family: <nome>` literal.
        // Sem `global`, a fonte nunca carrega.
        global: true,
      },
    ],
  },

  // Um único set de ícones (traço fino, combina com as setas do layout).
  icon: {
    serverBundle: { collections: ['lucide'] },
  },

  // O provider padrão (ipx + sharp) não roda em Cloudflare Workers.
  // `none` serve a imagem como está, sem redimensionar. Trocar por
  // `cloudflare` quando houver Image Transformations na zona. Ver AGENTS.md.
  image: {
    provider: 'none',
  },
})
