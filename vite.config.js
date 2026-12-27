import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
// Rapier loads its own .wasm in a way browsers do not know yet. physics-work.js fetches it instead, so only the file with the calls is wanted here
const rapier = () => ({ name: 'rapier', enforce: 'pre', resolveId(id, from) { if (/\.\/rapier_wasm3d(\.js)?$/.test(id) && /@dimforge\/rapier3d\//.test(from || '')) return this.resolve('@dimforge/rapier3d/rapier_wasm3d_bg.js', from, { skipSelf: true }); } });
// The figures on the start screen (scripts/figures.mjs) stand in the page itself, so they show before anything else is fetched. The code is about 3 MB more than what lies in public/
const figures = () => ({ name: 'figures', transformIndexHtml(html) { const f = JSON.parse(readFileSync(new URL('src/figures.json', import.meta.url), 'utf8')), say = { houses: (Math.floor(f.houses / 100) * 100).toLocaleString('en-GB'), km2: f.km2, landmarks: f.landmarks, rooms: f.rooms, mb: Math.round(f.bytes / 1e6 + 3) }; return html.replace(/%(\w+)%/g, (all, k) => say[k] ?? all); } });
// At the root while developing; in the repository's folder on GitHub Pages. For another address: BASE=/ npm run build
export default defineConfig(({ command, isPreview }) => ({ base: command === 'build' || isPreview ? process.env.BASE || '/aarhus-core/' : '/', plugins: [rapier(), figures()], optimizeDeps: { exclude: ['@dimforge/rapier3d'] },
  worker: { format: 'es', plugins: () => [rapier()] } })); // hall-work.js fetches only the room it is asked for
