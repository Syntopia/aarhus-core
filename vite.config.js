import { defineConfig } from 'vite';
// Rapier loads its own .wasm in a way browsers do not know yet. physics-work.js fetches it instead, so only the file with the calls is wanted here
const rapier = () => ({ name: 'rapier', enforce: 'pre', resolveId(id, from) { if (/\.\/rapier_wasm3d(\.js)?$/.test(id) && /@dimforge\/rapier3d\//.test(from || '')) return this.resolve('@dimforge/rapier3d/rapier_wasm3d_bg.js', from, { skipSelf: true }); } });
// At the root while developing; in the repository's folder on GitHub Pages. For another address: BASE=/ npm run build
export default defineConfig(({ command, isPreview }) => ({ base: command === 'build' || isPreview ? process.env.BASE || '/aarhus-core/' : '/', plugins: [rapier()], optimizeDeps: { exclude: ['@dimforge/rapier3d'] },
  worker: { format: 'es', plugins: () => [rapier()] } })); // hall-work.js fetches only the room it is asked for
