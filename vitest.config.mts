import { fileURLToPath } from 'node:url';
import { transformWithOxc } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [{
    // Next.js accepts JSX in .js files, Vite does not.
    name: 'jsx-in-js',
    enforce: 'pre',
    transform: (code, id) => /\/components\/.*\.js$/.test(id)
      ? transformWithOxc(code, id, { lang: 'jsx', jsx: { runtime: 'automatic' } })
      : null,
  }],
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
  test: { include: ['tests/**/*.test.{ts,tsx}'] },
});
