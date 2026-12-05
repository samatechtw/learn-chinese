// postcss-mixins / postcss-basics at-rules, e.g. `@mixin title 24px;`
const customAtRules = [
  'function',
  'if',
  'else',
  'return',
  'each',
  'include',
  'mixin',
  'define-mixin',
]

export default {
  root: true,
  extends: 'stylelint-config-recommended-vue',
  overrides: [
    // Vue style blocks use PostCSS variables and v-bind() expressions.
    { files: ['**/*.vue'], rules: { 'value-no-invalid': null } },
  ],
  rules: {
    'at-rule-empty-line-before': null,
    'no-empty-source': null,
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: customAtRules,
      },
    ],
    'at-rule-prelude-no-invalid': [true, { ignoreAtRules: customAtRules }],
    'declaration-empty-line-before': null,
    'rule-empty-line-before': null,
    'declaration-property-value-no-unknown': [
      true,
      {
        ignoreProperties: {
          '/.+/': '/([$])|(v-bind).+/',
        },
      },
    ],
  },
}
