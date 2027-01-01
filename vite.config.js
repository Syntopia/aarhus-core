import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { say as text } from './src/figure-text.js';
// Rapier loads its own .wasm in a way browsers do not know yet. physics-work.js fetches it instead, so only the file with the calls is wanted here
const rapier = () => ({ name: 'rapier', enforce: 'pre', resolveId(id, from) { if (/\.\/rapier_wasm3d(\.js)?$/.test(id) && /@dimforge\/rapier3d\//.test(from || '')) return this.resolve('@dimforge/rapier3d/rapier_wasm3d_bg.js', from, { skipSelf: true }); } });
// The figures on the start screen (scripts/figures.mjs) stand in the page itself, so they show before anything else is fetched.
const figures = () => ({ name: 'figures', transformIndexHtml(html) { const f = JSON.parse(readFileSync(new URL('src/figures.json', import.meta.url), 'utf8')), say = text(f); return html.replace(/%(\w+)%/g, (all, k) => say[k] ?? all); } });
// Safari runs a worker's first file again when another file imports it, and what the worker knew is gone (see src/build.js). So none may.
const doors = () => ({ name: 'doors', generateBundle(_, files) { const l = Object.values(files).filter(f => f.type === 'chunk'); for (const e of l) if (e.isEntry) for (const f of l) if (f !== e && (f.imports.includes(e.fileName) || f.dynamicImports.includes(e.fileName))) this.error(`${f.fileName} imports ${e.fileName}, the first file of a worker: Safari would run it twice`); } });
// The figure studio (people.html) is a page of its own, and the game uses nothing from its folder. Without this, each file saved there reloads the game too, in the middle of the Tour
const studio = () => ({ name: 'studio', apply: 'serve', hotUpdate({ file }) { if (this.environment.name !== 'client' || !/\/src\/people-lab\/[^?]*\.js$/.test(file)) return; this.environment.hot.send({ type: 'full-reload', path: '/people.html' }); return []; } });
// At the root while developing; in the repository's folder on GitHub Pages. For another address: BASE=/ npm run build
export default defineConfig(({ command, isPreview }) => ({ base: command === 'build' || isPreview ? process.env.BASE || '/aarhus-core/' : '/', plugins: [rapier(), figures(), studio()], optimizeDeps: { exclude: ['@dimforge/rapier3d'] },
  build: { rolldownOptions: { input: ['index.html', 'people.html'] } },
  worker: { format: 'es', plugins: () => [rapier(), doors()] } })); // hall-work.js fetches only the room it is asked for
