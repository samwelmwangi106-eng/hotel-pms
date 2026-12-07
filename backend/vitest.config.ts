import { defineConfig } from 'vitest/config';

/**
 * Vitest configuration for backend unit tests (auth services and middleware).
 */
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.ts'],
    clearMocks: true,
  },
});
