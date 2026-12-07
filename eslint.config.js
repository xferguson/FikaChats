import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist',
      'dev-dist',
      'coverage',
      'node_modules',
      'playwright-report',
      'test-results',
      'mockups',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    // Functional core: pure, deterministic, no classes, no side effects.
    files: ['src/{parser,engine,grading,content}/**/*.ts'],
    ignores: ['src/**/*.test.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ClassDeclaration',
          message: 'Functional core: no classes. Use data + pure functions.',
        },
        {
          selector: "MemberExpression[object.name='Math'][property.name='random']",
          message: 'Inject the seeded RNG instead of Math.random().',
        },
        {
          selector: "MemberExpression[object.name='Date'][property.name='now']",
          message: 'Pass time in as an argument; the core is deterministic.',
        },
        {
          selector: "NewExpression[callee.name='Date']",
          message: 'Pass time in as an argument; the core is deterministic.',
        },
      ],
      'no-restricted-globals': [
        'error',
        'localStorage',
        'sessionStorage',
        'window',
        'document',
        'fetch',
        'navigator',
      ],
    },
  },
  {
    // Node CLI scripts may log progress.
    files: ['scripts/**/*.mjs'],
    rules: { 'no-console': 'off' },
  },
  prettier,
);
