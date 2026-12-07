import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const at = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  test: {
    exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**'],
  },
  resolve: {
    alias: {
      '@sucata/rules': at('./packages/rules/src/index.ts'),
      '@sucata/protocol/validate': at('./packages/protocol/src/validate.ts'),
      '@sucata/protocol': at('./packages/protocol/src/index.ts'),
      '@sucata/room': at('./packages/room/src/index.ts'),
    },
  },
});
