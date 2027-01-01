// Search on the large map: a field that narrows places, houses and streets down while one types. The names (public/data/names.bin, 23 KB, scripts/names.mjs) are fetched when somebody first turns to the field.
import { unpack } from './unpack.js';
import { MARKS } from './marks/plan.js';
// two ways to write a name without its accents: "aarhus oe" and "arhus o" both find Aarhus Ø
const plain = s => s.toLowerCase().normalize('NFD').replace(/(?!\u030a)\p{M}/gu, '').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/(^| )s[ck]t(?= |$)/g, '$1sankt');
export const fold = s => { const p = plain(s); return [p.replace(/å/g, 'aa').replace(/æ/g, 'ae').replace(/ø/g, 'oe'), p.replace(/å/g, 'a').replace(/æ/g, 'ae').replace(/ø/g, 'o')]; };
const KIND = { place: 0, house: 1, street: 2 };
// entries: [{ name, kind, x, y, … }]. The best first: names that begin with what was typed, then words that do, then anything that holds it
export const index = entries => entries.map(e => ({
  ...e, keys: fold(e.also ? e.name + ' ' + e.also : e.name),
  aliasKeys: e.alias && fold(e.alias),
}));
export function search(all, text, most = 30) {
  const typed = fold(text); if (!typed[0]) return { hits: [], total: 0 }; const hits = [];
  for (const e of all) {
    let best = 9;
    for (let i = 0; i < 2; i++) {
      const k = e.keys[i], words = typed[i].split(' '), alias = e.aliasKeys?.[i];
      if (!words.every(w => k.includes(w))) continue;
      best = Math.min(best, k === typed[i] || alias === typed[i] ? 0 :
        k.startsWith(typed[i]) || alias?.startsWith(typed[i]) ? 1 :
        words.every(w => (' ' + k).includes(' ' + w)) ? 2 : 3);
    }
    if (best < 9) hits.push([best, e]);
  }
  hits.sort((a, b) => a[0] - b[0] || KIND[a[1].kind] - KIND[b[1].kind] || a[1].name.length - b[1].name.length || (a[1].name < b[1].name ? -1 : a[1].name > b[1].name ? 1 : 0)); return { hits: hits.slice(0, most).map(h => h[1]), total: hits.length };
}
// the filling stations built by hand: most have no place on the map and no name in it. `also`: other words that find them
const FUEL = 'petrol gas tankstation benzin', STATIONS = MARKS.filter(m => m.with === 'tank').map(m => ({ name: m.name.replace(/^The filling station on /, 'Filling station, '), also: FUEL, kind: 'house', x: m.at[0], y: m.at[1], H: 6 }));
// what is found near a place of the same name is that place
export const entries = (places, { h, s }) => { const own = places.map(p => ({ name: p.name, also: /filling station/i.test(p.name) ? FUEL : '', kind: 'place', x: p.tx, y: p.ty, place: p })), key = n => fold(n)[0]; return index([...own, ...STATIONS.filter(e => !own.some(p => p.also && Math.hypot(p.x - e.x, p.y - e.y) < 20)), ...h.filter(([n, x, y]) => !own.some(p => key(p.place.short) === key(n) && Math.hypot(p.x - x, p.y - y) < 250)).map(([name, x, y, H]) => ({ name, kind: 'house', x, y, H })), ...s.filter(([n, x, y]) => !own.some(p => key(p.name) === key(n) && Math.hypot(p.x - x, p.y - y) < 600)).map(([name, x, y]) => ({ name, kind: 'street', x, y }))]); };

export const CSS = `#chart .find{position:absolute;left:var(--find-left);top:12px;z-index:6;width:min(300px,calc(100% - var(--find-left) - 72px));box-sizing:border-box}#chart .find input{user-select:text;-webkit-user-select:text;width:100%;height:40px;box-sizing:border-box;border:0;border-radius:8px;background:#15262c;color:#fff;font:inherit;font-size:14px;padding:0 38px 0 36px;outline-offset:2px;-webkit-appearance:none;appearance:none}#chart .find input::placeholder{color:#c3ced2;opacity:1}#chart .find input::-webkit-search-cancel-button{display:none}#chart .find>svg{position:absolute;left:11px;top:11px;width:18px;height:18px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;pointer-events:none}#chart .find>button{position:absolute;right:0;top:0;width:40px;height:40px;padding:0;border:0;background:none;color:#fff;font-size:20px;line-height:1}#chart .find>button[hidden]{display:none}
#chart .hits{margin:6px 0 0;padding:6px;max-height:min(440px,calc(100dvh - 220px));overflow:auto;box-sizing:border-box;background:#fffffff5;border-radius:8px;box-shadow:0 1px 6px #0004;touch-action:pan-y;scrollbar-width:thin}#chart .hits[hidden]{display:none}#chart .hits [role=option]{display:flex;align-items:center;gap:9px;min-height:40px;padding:3px 8px 3px 6px;border-radius:6px;cursor:pointer}#chart .hits [aria-selected=true]{background:#15262c;color:#fff}#chart .hits i{flex:none;width:26px;height:26px;border-radius:50%;background:var(--c);display:grid;place-items:center}#chart .hits svg{width:16px;height:16px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#chart .hits b{display:block;font-weight:650;overflow-wrap:anywhere}#chart .hits small{display:block;font-size:12px;opacity:.75}#chart .hits p{position:static;padding:8px;pointer-events:auto}
#chart.seeking .how{display:none}@media(max-width:700px){#chart .find{left:12px;top:58px;width:calc(100% - 76px)}#chart .find input{font-size:16px}#chart .hits{max-height:min(320px,calc(100dvh - 330px));min-height:52px}}`;
// add: makes an element (map.js). icon(e): [path, colour] of an entry. area(x, y): the part of town. found(list): what is left, or null when the field is empty. look(e): the one that is marked. pick(e): go there
export function finder({ add, places, icon, area, found, look, pick }) {
  const box = add('div', { className: 'find', innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 4A6.5 6.5 0 1 1 10.5 17A6.5 6.5 0 1 1 10.5 4M15.5 15.5L21 21"/></svg>' }), field = add('input', { type: 'search', placeholder: 'Search buildings and streets', autocomplete: 'off', spellcheck: false, enterKeyHint: 'go' }, box), wipe = add('button', { type: 'button', textContent: '×', title: 'Clear the search', hidden: true, onclick: () => { clear(); field.focus(); } }, box), list = add('div', { className: 'hits', id: 'hits', hidden: true }, box);
  for (const [k, v] of Object.entries({ role: 'combobox', 'aria-label': 'Search buildings and streets', 'aria-controls': 'hits', 'aria-expanded': 'false', 'aria-autocomplete': 'list', autocapitalize: 'off' })) field.setAttribute(k, v); wipe.setAttribute('aria-label', 'Clear the search'); list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Found');
  let guide = null, all = entries(places, { h: [], s: [] }), state = 0 /* 1: on its way, 2: here, 3: failed */, hits = [], n = -1;
  const fetchNames = async () => { if (guide || state === 1 || state === 2) return; state = 1; try { all = entries(places, await (await unpack('/data/names.bin')).json()); state = 2; } catch { state = 3; } if (field.value.trim()) run(); };
  const mark = (i, how) => { n = i; [...list.querySelectorAll('[role=option]')].forEach((o, j) => { o.setAttribute('aria-selected', j === n); if (j === n && how) o.scrollIntoView({ block: 'nearest' }); }); if (n >= 0) field.setAttribute('aria-activedescendant', 'hit' + n); else field.removeAttribute('aria-activedescendant'); if (how && hits[n]) look(hits[n]); };
  function run() {
    const text = field.value, r = search(guide || all, text), on = !!text.trim(); hits = r.hits; wipe.hidden = !text; list.hidden = !on; field.setAttribute('aria-expanded', on); list.textContent = ''; list.scrollTop = 0;
    hits.forEach((e, i) => { const o = add('div', { id: 'hit' + i, onclick: () => pick(e), onpointermove: q => { if (q.pointerType === 'mouse' && n !== i) mark(i); } }, list); o.setAttribute('role', 'option'); const [d, c] = icon(e); o.style.setProperty('--c', c); add('i', { innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>` }, o); const t = add('span', {}, o); add('b', { textContent: e.name }, t); add('small', { textContent: e.detail || [{ place: 'Place', house: 'Building', street: 'Street' }[e.kind], area(e.x, e.y)].filter(Boolean).join(' · ') }, t); });
    const da = box.lang === 'da';
    const note = !guide && state === 1 ? 'Fetching the names …' : !guide && state === 3 ? 'The names could not be fetched. Only the marked places are searched.' : !hits.length ? (da ? 'Ingen resultater' : 'Nothing found') : r.total > hits.length ? da ? `${r.total - hits.length} flere. Skriv mere for at afgrænse søgningen.` : `${r.total - hits.length} more. Keep typing to narrow it down.` : ''; if (note) add('p', { textContent: note }, list).setAttribute('role', 'status');
    found(on ? hits : null); mark(on && hits.length ? 0 : -1);
  }
  function clear() { if (!field.value && list.hidden) return; field.value = ''; run(); }
  field.addEventListener('focus', fetchNames); field.addEventListener('input', run); box.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
  function useGuide(entries, lang) {
    guide = entries;
    const da = guide && lang === 'da';
    box.lang = da ? 'da' : 'en';
    wipe.title = da ? 'Ryd søgning' : 'Clear the search';
    wipe.setAttribute('aria-label', wipe.title);
    list.setAttribute('aria-label', da ? 'Resultater' : 'Found');
    field.placeholder = !guide ? 'Search buildings and streets' : da ? 'Navn, arkitekt, adresse' : 'Name, architect, address';
    field.setAttribute('aria-label', field.placeholder);
    if (field.value) {
      if (!guide) fetchNames();
      run();
    }
  }
  return { box, clear, useGuide, get on() { return !list.hidden; }, focus() { field.focus(); field.select(); },
    // a key while one is typing: true if it was meant for the list
    key(e) { if (e.target !== field) return false; if (e.isComposing) return true; const c = e.key; if (c === 'ArrowDown' || c === 'ArrowUp') { if (hits.length) mark((n + (c === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length, true); e.preventDefault(); } else if (c === 'Enter') { if (hits[n]) pick(hits[n]); e.preventDefault(); } else if (c === 'Escape') { if (field.value) clear(); else field.blur(); e.preventDefault(); } return true; } };
}
