# LIÇÕES

Bugs de produção já resolvidos. Um por seção: sintoma, causa raiz, correção,
como evitar. Leia antes de mexer no código.

## 2026-12-04 — Plus Jakarta Sans não carregava (QA mostrava fonte do sistema)
- **Sintoma:** QA renderizava com a fonte de fallback; nenhum erro em build ou console.
- **Causa:** `@nuxt/fonts` só gera `@font-face` quando encontra `font-family: <nome>`
  literal no CSS. O nome vive só dentro do token `--fg-font-sans`, então o módulo
  nunca detectou o uso.
- **Correção:** `global: true` na família em `nuxt.config.ts` (`fonts.families`).
- **Como evitar:** ao adicionar/trocar fonte, confirmar no HTML servido que existe
  `@font-face` para ela e que o `.woff2` responde 200 — não basta o nome aparecer no CSS.

<!-- Formato:
## AAAA-MM-DD — título curto
- **Sintoma:**
- **Causa:**
- **Correção:**
- **Como evitar:**
-->
