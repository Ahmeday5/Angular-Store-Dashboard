import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ['test/**/*.spec.ts'],
    globalSetup: './test/support/server.ts',
    testTimeout: 20_000,
    hookTimeout: 20_000,
  },
});
