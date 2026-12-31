// The car radio: songs about Aarhus made for the game (scripts/radio.mjs). Off until somebody turns it on, and nothing is fetched before that; then one song at a time, as it plays.
// It plays in the car only: whoever gets out, flies, takes the Tour or steps into a house hears it fade, and it goes on where it was.
import { asset } from './unpack.js';
export const SONGS = [
  ['coastroad', 'Midnight on the Coast Road', 'Surfrock'],
  ['velvet', 'Velvet Motorway', 'Electronic lounge'],
  ['chrome', 'Chrome and Cognac', 'Electronic lounge'],
  ['vestenvind', 'Vestenvind', 'Indierock'],
  ['patio', 'Three Guitars at Noon', 'Spanish guitar'],
  ['overcoat', 'My Winter Overcoat', 'Folk noir'],
  ['harbour', 'Harbour Lights', 'Deep house'],
  ['glass', 'Glass Pavilion', 'Electronic lounge'],
  ['nattog', 'Nattog over Spanien', 'Nordic jazz noir'],
  ['ringroad', 'Ring Road Arpeggios', 'Minimalism'],
  ['salme', 'Hymn for a Grey Morning', 'Nordic piano'],
  ['tidewater', 'Tidewater Pulse', 'Symphonic minimalism'],
  ['twelve', 'Twelve Beats from Shore', 'Symphonic minimalism'],
  ['driftphase', 'Two Trains, One Track', 'Symphonic minimalism'],
  ['slowlight', 'Slow Light over the Bay', 'Symphonic minimalism'],
  ['afterrain', 'After the Rain Comes Down', 'Eighties rock'],
  ['brassfire', 'Green Light Saturday', 'Eighties pop'],
  ['mirrorlane', 'Someone in the Mirror', 'Eighties rock'],
  ['longwayhome', 'Take the Long Way Round', 'Eighties ballad'],
  ['northgate', 'The Gates of the North', 'Romantic symphony'],
  ['stormriders', 'Riders on the Bay', 'Romantic symphony'],
  ['lastlight', 'Last Light, Rising', 'Romantic symphony'],
];
const CSS = `#radio{position:fixed;left:24px;bottom:250px;z-index:3;display:flex;align-items:center;gap:10px;background:#15262ce6;color:#fff;border-radius:8px;padding:8px 8px 8px 14px;font-size:13px;line-height:1.3;transition:opacity .5s}#radio.away{opacity:0;pointer-events:none;visibility:hidden;transition:opacity .5s,visibility 0s .5s}#radio b{display:block;font-size:14px}#radio button{width:36px;height:36px;padding:0;border:0;border-radius:6px;background:#2c4049;color:#fff;cursor:pointer;display:grid;place-items:center}#radio button:hover{background:#3a555f}#radio button:focus-visible{outline:2px solid #fff}#radio svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
body.touring #radio{display:none}body.touch #radio{left:18px;bottom:auto;top:74px}@media(max-width:700px){#radio{bottom:170px}}`;
export function radio({ changed }) {
  let on = false, car = true, i = 0, player = null, card = null, line, shown = 0, loud = 0, failed = 0, asked = false;
  const say = (s = 7) => { shown = s; line.innerHTML = ''; const b = document.createElement('b'); b.textContent = SONGS[i][1]; line.append(b, car ? 'Radio Aarhus Core · ' + SONGS[i][2] : 'Plays when you are in the car'); };
  const load = () => { player.src = asset(`/radio/${SONGS[i][0]}.m4a`); asked = false; say(); };
  const step = d => { i = (i + d + SONGS.length) % SONGS.length; load(); };
  const make = () => {
    document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); card = Object.assign(document.createElement('div'), { id: 'radio', className: 'away' }); card.setAttribute('role', 'group'); card.setAttribute('aria-label', 'Car radio'); line = document.createElement('div'); line.setAttribute('role', 'status'); card.append(line);
    for (const [name, d, f] of [['Previous song', 'M17 6l-8 6 8 6zM7 6v12', () => step(-1)], ['Next song (J)', 'M7 6l8 6-8 6zM17 6v12', () => step(1)], ['Turn the radio off (N)', 'M7 7l10 10M17 7L7 17', () => toggle()]]) { const b = document.createElement('button'); b.type = 'button'; b.title = name; b.setAttribute('aria-label', name); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; b.onclick = () => { b.blur(); f(); }; card.append(b); }
    document.body.append(card); player = new Audio(); player.preload = 'auto'; player.volume = 0; player.onplaying = () => { failed = 0; }; player.onended = () => step(1);
    player.onerror = () => { if (!on || !player.getAttribute('src')) return; if (++failed < SONGS.length) step(1); else { toggle(); shown = 5; line.textContent = 'No radio signal'; } }; // no net: not round and round for ever
    document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
  };
  const hush = () => { if (player && !player.paused) player.pause(); asked = false; loud = 0; };
  const play = () => { if (asked) return; asked = true; player.play().catch(e => { if (e.name !== 'AbortError') setTimeout(() => { asked = false; }, 1000); }); }; // a browser may want another press first
  function toggle() { on = !on; if (on) { if (!card) make(); failed = 0; if (player.getAttribute('src')) say(); else load(); /* from the press itself, or an iPhone says no */ player.volume = 0; play(); } else { hush(); shown = 0; } changed(on); }
  return { toggle, next() { on ? step(1) : toggle(); }, get on() { return on; }, get song() { return SONGS[i][0]; }, get player() { return player; },
    tick(dt, inCar, volume) { car = inCar; if (!card) return; shown -= dt; const want = on && inCar && !document.hidden ? Math.min(1, volume * .8) : 0; loud += Math.max(-dt * 1.6, Math.min(dt * 1.6, want - loud)); if (want && player.paused && !player.ended) play(); if (!want && loud < .01 && !player.paused) hush(); else if (Math.abs(player.volume - loud) > .004) player.volume = Math.max(0, Math.min(1, loud)); const away = !(shown > 0) && !card.matches(':hover,:focus-within'); if (card.classList.contains('away') !== away) card.classList.toggle('away', away); } };
}
