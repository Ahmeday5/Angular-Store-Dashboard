import eslint from '@eslint/js';
import angular from 'angular-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

/**
 * Dependencies point one way: features and layouts > shared > domain > core.
 * Each entry lists what a folder must not import.
 */
const LAYERS = {
  core: ['@domain/*', '@shared/*', '@layouts/*', '@features/*'],
  domain: ['@shared/*', '@layouts/*', '@features/*'],
  shared: ['@layouts/*', '@features/*'],
  layouts: ['@features/*'],
  features: ['@features/*'],
};

const boundaries = Object.entries(LAYERS).map(([layer, forbidden]) => ({
  files: [`src/app/${layer}/**/*.ts`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: forbidden,
            message: `${layer} must not depend on these layers. See "Architecture" in the README.`,
          },
          {
            regex: '^(\\.\\./)+(core|domain|shared|layouts|features|storefront|admin|login)/',
            message: 'Import other layers through their alias, and never one feature from another.',
          },
        ],
      },
    ],
  },
}));

export default defineConfig([
  globalIgnores(['dist/', '.angular/', '_starter-archive/', 'playwright-report/', 'test-results/']),
  {
    files: ['**/*.ts'],
    extends: [eslint.configs.recommended, tseslint.configs.strict, angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      // Templates and styles always live in their own files.
      '@angular-eslint/component-max-inline-declarations': [
        'error',
        { template: 0, styles: 0, animations: 0 },
      ],
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      // `output<void>()` is how Angular types an output without a value.
      '@typescript-eslint/no-invalid-void-type': 'off',
      '@typescript-eslint/no-non-null-assertion': 'error',
    },
  },
  ...boundaries,
  {
    files: ['src/**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
  },
]);
