import { defineConfig } from 'vite';
// At the root while developing; in the repository's folder on GitHub Pages. For another address: BASE=/ npm run build
export default defineConfig(({ command, isPreview }) => ({ base: command === 'build' || isPreview ? process.env.BASE || '/aarhus-core/' : '/',
  worker: { format: 'es' } })); // hall-work.js fetches only the room it is asked for
