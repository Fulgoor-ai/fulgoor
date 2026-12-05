// Garante a regra do design system: componentes só usam tokens (var(--fg-*)).
// Valores crus só são permitidos em tokens.css, que é onde eles são definidos.
/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard-vue'],
  plugins: ['stylelint-declaration-strict-value'],
  ignoreFiles: ['.nuxt/**', '.output/**', 'node_modules/**', 'coverage/**'],
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla', 'oklch', 'linear-gradient', 'radial-gradient', 'conic-gradient'],
    'scale-unlimited/declaration-strict-value': [
      [
        '/color$/',
        'fill',
        'stroke',
        'background',
        'font-size',
        'font-weight',
        'font-family',
        'line-height',
        'letter-spacing',
        '/radius/',
        'box-shadow',
        'z-index',
        '/^(margin|padding|gap|row-gap|column-gap)/',
        '/duration$/',
        '/timing-function$/',
      ],
      {
        ignoreValues: [
          '0', 'auto', 'none', 'inherit', 'initial', 'unset', 'currentcolor', 'transparent', '100%',
        ],
        ignoreFunctions: false,
        disableFix: true,
        message: 'Use um token var(--fg-*) em "${property}". Ver .claude/skills/design-system.',
      },
    ],
    // Prefixo --fg-* em todo custom property.
    'custom-property-pattern': ['^fg-[a-z0-9-]+$', { message: 'Custom properties usam o prefixo --fg-' }],
    // BEM-ish (.card__title, .card--compact)
    'selector-class-pattern': null,
  },
  overrides: [
    {
      files: ['layers/base/app/assets/css/tokens.css'],
      rules: {
        'color-no-hex': null,
        'function-disallowed-list': null,
        'scale-unlimited/declaration-strict-value': null,
      },
    },
  ],
}
