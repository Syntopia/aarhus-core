// The door to the workers that build the town: all it does is fetch build-jobs.js, and keep what is asked meanwhile.
// It must stay this small. When the game is packed, whatever a worker's first file shares with later ones is put in that first file, and the later ones import it back. Safari then runs it a second time, and the worker forgets the map it was given: until 29 December 2026 no iPad or iPhone could start the game. `npm run build` stops if it happens again (vite.config.js)
const early = []; self.onmessage = e => early.push(e);
import('./build-jobs.js').then(() => { for (const e of early) self.onmessage(e); }); // it sets its own onmessage; if it cannot be fetched, the page hears of it as an error
