import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base: works at any URL, e.g. https://<user>.github.io/<repo>/
  base: './',
  build: {
    target: 'es2020',
    cssMinify: true,
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
  },
  server: { host: true },
});
