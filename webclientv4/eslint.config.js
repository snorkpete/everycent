import pluginVue from 'eslint-plugin-vue';
import vueTsConfig from '@vue/eslint-config-typescript';
import vuePrettierConfig from '@vue/eslint-config-prettier';
import localRules from './tools/eslint-rules/index.js';

export default [
  ...pluginVue.configs['flat/recommended'],
  ...vueTsConfig(),
  vuePrettierConfig,
  {
    rules: {
      'vue/block-order': ['error', { order: ['template', 'script', 'style'] }],
      // Always brace if/else/loop bodies: a one-line `if (x) return;` is easy to misread.
      curly: ['error', 'all'],
      // Catch components used in a template but never imported, which render as a
      // bare HTML element instead of failing.
      'vue/no-undef-components': [
        'error',
        { ignorePatterns: ['^router-(view|link)$', '^Router(View|Link)$'] },
      ],
      // ignoreRestSiblings: allows `const { unwanted, ...rest } = obj` without
      // flagging `unwanted` — standard destructure-to-omit pattern (e.g. transactionStore.ts)
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },
  {
    plugins: { local: localRules },
    rules: { 'local/no-api-gateway-outside-api-modules': 'error' },
  },
];
