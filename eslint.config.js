import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Testlerin atlanmasını veya tek teste daraltılmasını engeller.
const focusedOrSkippedTests = ['describe', 'it', 'test'].flatMap((object) =>
  ['only', 'skip', 'todo'].map((property) => ({
    object,
    property,
    message: 'Testleri atlamak veya daraltmak yasak (AGENTS.md).',
  })),
);

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'playwright-report', 'test-results', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      ecmaVersion: 2023,
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    files: ['**/*.{js,mjs}'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    // Katman kuralı: fizik motoru UI, render, oyun katmanına veya tarayıcıya bağımlı olamaz.
    files: ['src/physics/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-dom', 'react/*', 'react-dom/*'],
              message: 'physics katmanı React kullanamaz.',
            },
            {
              group: ['**/app/**', '**/render/**', '**/game/**', '../app', '../render', '../game'],
              message: 'physics katmanı üst katmanları import edemez.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        'window',
        'document',
        'navigator',
        'requestAnimationFrame',
        'performance',
        'HTMLCanvasElement',
        'CanvasRenderingContext2D',
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Fizik deterministik olmalı.' },
        { object: 'Date', property: 'now', message: 'Fizik gerçek zamana bağlı olamaz.' },
      ],
    },
  },
  {
    // render katmanı React ve app katmanını import edemez.
    files: ['src/render/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-dom', 'react/*', 'react-dom/*'],
              message: 'render katmanı React kullanamaz.',
            },
            {
              group: ['**/app/**', '../app'],
              message: 'render katmanı app katmanını import edemez.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.test.ts', 'tests/**/*.ts'],
    rules: {
      'no-restricted-properties': ['error', ...focusedOrSkippedTests],
    },
  },
  prettier,
);
