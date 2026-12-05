// Design system: tokens, primitivos Ui*, utilitários sem domínio.
// NÃO depende de nenhum outro contexto.
export default defineNuxtConfig({
  css: [
    new URL('./app/assets/css/tokens.css', import.meta.url).pathname,
    new URL('./app/assets/css/base.css', import.meta.url).pathname,
  ],
  // components/ui/Button.vue → <UiButton>
})
