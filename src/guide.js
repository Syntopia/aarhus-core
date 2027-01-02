// All names, stories and sources are local. Only the links in the open card can leave the game.
import { Vector3 } from 'three';
import catalogue from './guide-data.json';
import translations from './guide-en.json';
import { onRoof, directory, symbol, isMarker, layout, RANGE, projectAnchor, visible } from './guide-layout.js';
import { guideView, luckyPlace } from './guide-view.js';
import './guide.css';

const { places, sources } = catalogue;
const LANGUAGE = 'aarhus-guide-language';
const copy = {
  da: {
    back: 'Tilbage', next: 'Næste', close: 'Luk', enter: 'Gå indenfor', fly: 'Flyv derhen',
    unknown: 'Ikke oplyst', year: 'År', built: 'Byggeår', artist: 'Kunstner', architect: 'Arkitekt',
    location: 'Placering', address: 'Adresse', here: 'På stedet', nearby: 'I nærheden',
    see: 'Se stedet', works: 'Værker i bygningen', sources: 'Kilder',
  },
  en: {
    back: 'Back', next: 'Next', close: 'Close', enter: 'Go inside', fly: 'Fly there',
    unknown: 'Not recorded', year: 'Year', built: 'Year built', artist: 'Artist', architect: 'Architect',
    location: 'Location', address: 'Address', here: 'About this place', nearby: 'Nearby',
    see: 'View place', works: 'Art in the building', sources: 'Sources',
  },
};
const paths = {
  house: 'M3 21V8l9-5 9 5v13H3Zm5 0v-7h8v7M8 9v1m8-1v1',
  art: 'M12 2l9 9-9 9-9-9zM3 22h18M9 10l3-3 3 3',
  hall: 'M2 9l10-6 10 6H2Zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20',
  church: 'M12 2v7M9 5h6M3 21v-8l9-5 9 5v8H3Zm7 0v-5h4v5',
  close: 'M6 6l12 12M6 18 18 6',
  arrow: 'M19 12H5m7-7-7 7 7 7',
  there: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
};
const icon = key => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
function el(tag, parent, text, cls) {
  const o = document.createElement(tag);
  if (text) o.textContent = text;
  if (cls) o.className = cls;
  parent.append(o);
  return o;
}
function control(parent, key, title, action) {
  const b = el('button', parent);
  b.innerHTML = icon(key);
  b.setAttribute('aria-label', title);
  b.title = title;
  b.onclick = action;
  return b;
}

export function cityGuide({ camera, solid, rise, nave, free, button, canvas, fly, enter, tiles, settings }) {
  let lang = 'da', mapLanguage, refreshMap;
  try { if (localStorage.getItem(LANGUAGE) === 'en') lang = 'en'; } catch {}
  const distance = d => d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1).replace('.', lang === 'da' ? ',' : '.') + ' km';
  const nameOf = p => lang === 'en' && p.en.name || p.name;
  const root = el('div', document.querySelector('#hud'), '', 'byguide');
  root.hidden = true;
  const panel = el('dialog', document.body, '', 'guide-panel');
  panel.setAttribute('aria-labelledby', 'guide-title');
  panel.onclick = e => {
    if (e.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close();
  };
  panel.onkeydown = e => {
    e.stopPropagation();
    if (e.code === 'KeyL' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) lucky();
    if (e.code === 'KeyI' && !e.metaKey && !e.ctrlKey) panel.close();
  };
  // Keep the building centred in the space beside (or above) its card.
  function frameCard() {
    if (!panel.open || !panel.classList.contains('here')) {
      if (camera.view?.enabled) camera.clearViewOffset();
      return;
    }
    const { left, top } = panel.getBoundingClientRect();
    const bottom = innerWidth <= 700;
    camera.setViewOffset(innerWidth, innerHeight, bottom ? 0 : (innerWidth - left) / 2,
      bottom ? (innerHeight - top) / 2 : 0, innerWidth, innerHeight);
  }
  panel.onclose = frameCard;
  addEventListener('resize', frameCard);
  const labels = new Map(), eye = {}, v = new Vector3();
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = '600 13px system-ui';
  // Keep the original place object for travel, rooms and camera presets.
  const all = places.map(p => ({ ...p, en: translations[p.name + ' ' + p.x], z: p.h + (p.room ? 0 : rise(p.x, p.y)) }));
  const markers = all.filter(isMarker);
  const rooms = { cathedral: 'Aarhus Domkirke', dokk: 'Dokk1', aros: 'ARoS Kunstmuseum', stue: 'Møntmestergården',
    raadhus: 'Aarhus Rådhus', krypt: 'Kryptkirken', foyer: 'Musikhuset Aarhus', teater: 'Aarhus Teater', mad: 'Markedshallen', tropic: 'Væksthusene' };
  const homes = Object.fromEntries(Object.entries(rooms).map(([id, name]) => [id, all.find(p => p.name === name)]));
  const from = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const range = p => p.room ? (p.room === nave.where ? from(eye, p) : Infinity) : from(nave.inside ? homes[nave.where] || eye : eye, p);
  function languageButton(b, compact) {
    b.lang = lang === 'da' ? 'en' : 'da';
    b.title = b.lang === 'en' ? 'Switch to English' : 'Skift til dansk';
    b.setAttribute('aria-label', b.title);
    b.textContent = compact ? b.lang.toUpperCase() : b.lang === 'en' ? 'English' : 'Dansk';
    b.onclick = () => {
      lang = b.lang;
      try { localStorage.setItem(LANGUAGE, lang); } catch {}
      updateLanguage();
      if (panel.open) {
        card(current, currentBack);
        panel.querySelector('.language').focus({ preventScroll: true });
      }
    };
  }
  function updateLanguage() {
    root.lang = panel.lang = title.lang = lang;
    for (const p of markers) p.width = Math.min(256, Math.ceil(measure.measureText(nameOf(p)).width) + 99);
    root.replaceChildren();
    labels.clear();
    last = -Infinity;
    if (!title.hidden) title.querySelector('span').textContent = nameOf(destination);
    if (mapLanguage) languageButton(mapLanguage, true);
    refreshMap?.();
  }
  function bindLanguage(b, refresh) {
    mapLanguage = b;
    refreshMap = refresh;
    languageButton(b, true);
  }
  function open(title, caption, back, here) {
    const text = copy[lang];
    free();
    panel.replaceChildren();
    panel.classList.toggle('here', here);
    const row = el('header', panel);
    if (back) control(row, 'arrow', text.back, back);
    el('span', row, caption);
    languageButton(el('button', row, '', 'language'));
    if (here) {
      const next = el('button', row, text.next, 'next');
      el('kbd', next, 'L');
      next.onclick = lucky;
    }
    control(row, 'close', text.close, () => panel.close());
    el('h2', panel, title).id = 'guide-title';
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    row.lastChild.focus({ preventScroll: true });
  }
  function card(p, back) {
    current = p;
    currentBack = back;
    const text = copy[lang], info = lang === 'en' ? { ...p, ...p.en } : p;
    eye.x = camera.position.x; eye.y = -camera.position.z;
    const here = p === destination && !nave.inside && camera.position.distanceTo(arrival) < 8;
    const d = range(p);
    open(info.name, info.kind + (!here && isFinite(d) && (!nave.inside || p.room) ? '  /  ' + distance(d) : ''), back, here);
    if (info.name !== p.name) el('div', panel, p.name, 'local-name').lang = 'da';
    if (!here) {
      const there = el('button', panel, '', 'go');
      there.innerHTML = icon('there');
      there.append(p.room ? text.enter : text.fly);
      there.onclick = () => jump(p);
    }
    const art = symbol(p) === 'art', details = el('dl', panel);
    function field(k, value) {
      el('dt', details, k);
      el('dd', details, value || text.unknown, value ? '' : 'unsure');
    }
    field(art || !/^\d{3,4}/.test(p.year || '') && p.year ? text.year : text.built, info.year);
    field(art ? text.artist : text.architect, info.by);
    field(art || !/\d/.test(p.address) ? text.location : text.address, info.address);
    let subject = p;
    if (!p.story) {
      subject = all.filter(a => a.story && !a.room && a !== p && a.rank > 1)
        .sort((a, b) => from(p, a) - from(p, b))[0];
    }
    const note = el('section', panel);
    el('h3', note, p.story ? text.here : text.nearby + ' · ' + distance(from(p, subject)));
    if (!p.story) el('b', note, nameOf(subject));
    const story = lang === 'en' ? subject.en.story : subject.story;
    for (const paragraph of story.split('\n')) el('p', note, paragraph);
    if (!p.story) el('button', note, text.see + '  →').onclick = () => card(subject, () => card(p, back));
    const works = all.filter(a => a.room && homes[a.room] === p);
    if (works.length) {
      const related = el('section', panel);
      el('h3', related, text.works);
      for (const work of works) el('button', related, nameOf(work) + '  →').onclick = () => card(work, () => card(p, back));
    }
    const links = el('footer', panel);
    el('b', links, text.sources);
    const used = new Set();
    for (const index of new Set([...p.refs, ...subject.refs])) {
      const url = new URL(sources[index]), name = url.hostname.replace(/^www\./, '');
      const link = el('a', links, name + (used.has(name) ? ' ⁺' : ''));
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.title = url.href;
      used.add(name);
    }
    frameCard();
  }

  // The destination stays readable without switching on all the labels.
  const title = el('button', document.querySelector('#hud'), '', 'guide-arrival');
  title.hidden = true;
  title.setAttribute('aria-live', 'polite');
  const works = { Gongen: 'gong', 'Domkirkens altertavle': 'altar', Døbefonten: 'font', Prædikestolen: 'pulpit' };
  const arrival = new Vector3();
  let current, currentBack, destination, timer;
  function lucky() {
    jump(luckyPlace(all, panel.open ? current : destination), true);
  }
  function jump(p, showCard = false) {
    if (panel.open) panel.close();
    free();
    title.hidden = true;
    clearTimeout(timer);
    if (p.room) return enter(p, works[p.name]);
    fly(p, () => guideView(p, tiles(), solid, rise, settings.fov, camera.aspect), () => {
      destination = p;
      arrival.copy(camera.position);
      last = -Infinity;
      if (showCard) return card(p);
      title.innerHTML = icon('there');
      el('span', title, nameOf(p));
      title.onclick = () => card(p);
      title.hidden = false;
      timer = setTimeout(() => { title.hidden = true; }, 8000);
    });
  }

  let on = false, last = -Infinity, room;
  function toggle() {
    on = !on;
    if (panel.open) panel.close();
    free();
    root.hidden = !on;
    canvas.classList.toggle('guide-drag', on);
    button.setAttribute('aria-pressed', on);
    if (!on) { for (const b of labels.values()) b.remove(); labels.clear(); }
    last = -Infinity;
  }
  function project(p, w, h) {
    if (!projectAnchor(v, camera, p)) return false;
    p.left = (v.x + 1) * w / 2;
    p.top = (1 - v.y) * h / 2;
    return p.left > p.width / 2 + 6 && p.left < w - p.width / 2 - 6 && p.top >= 65 && p.top < h - 8;
  }
  function insideView(p) {
    // Rooms use local metres. Stop at partitions and at solid floors.
    if (p.room === 'dokk' && eye.z < 5.5) return false;
    // The altar's own communion rail is several metres in front of the artwork.
    let atWork = true;
    for (let i = 0; i < p.d; i++) {
      const t = i / p.d;
      if (nave.inn.free(p.x + (eye.x - p.x) * t, p.y + (eye.y - p.y) * t, nave.floor) >= 0) atWork = false;
      else if (!atWork || i > 5) return false;
    }
    return true;
  }
  function tick(now, blocked) {
    root.hidden = blocked || panel.open;
    if (blocked || panel.open) { last = -Infinity; return; }
    const w = innerWidth, h = innerHeight, small = w < 700 || h < 480;
    const c = camera.position;
    eye.x = c.x; eye.y = -c.z; eye.z = c.y;
    if (now - last >= 120 || room !== nave.where || now < last) {
      last = now;
      room = nave.where;
      const candidates = [], blocks = [{ l: 0, t: 0, r: w, b: w < 701 ? 100 : 59 },
        { l: 0, t: h - (small ? 161 : 248), r: small ? 165 : 239, b: h },
        { l: w - 152, t: h - 153, r: w, b: h },
        { l: -1e4, t: 0, r: 4, b: h }, { l: w - 4, t: 0, r: 1e4, b: h }];
      for (const p of markers) {
        if (p.room !== room) continue;
        const d = from(p, eye), rank = p.rank || 1;
        if (d < 1 || d > (room ? 86 : RANGE[rank])) continue;
        if (!p.room) { p.z = onRoof(p, solid); p.deep = solid.reach(p.x, p.y); } // its tile may have come since the last look
        // Approach a tall facade at street level without losing the label above the screen.
        p.aim = Math.min(p.z, c.y + d * (rank === 3 ? .23 : .19));
        if (!project(p, w, h)) continue;
        p.score = d / rank + Math.abs(v.x) * 55 - (rank === 3 ? 46 : 0) - (labels.has(p) ? 18 : 0);
        p.d = d;
        candidates.push(p);
      }
      const chosen = layout(candidates, blocks, small ? 5 : 10, p =>
        room ? insideView(p) : visible(eye, p, p.d, solid, rise));
      for (const [p, b] of labels) if (!chosen.includes(p)) { b.remove(); labels.delete(p); p.shift = p.slid = 0; }
      for (const p of chosen) {
        let b = labels.get(p);
        if (!b) {
          b = control(root, symbol(p), nameOf(p), () => card(p));
          b.className = 'guide-pin';
          b.style.width = p.width + 'px';
          el('span', b, nameOf(p));
          el('small', b);
          labels.set(p, b);
          p.slid = p.shift;
        }
        const text = distance(p.d);
        if (b.lastChild.textContent !== text) b.lastChild.textContent = text;
      }
    }
    for (const [p, b] of labels) {
      b.hidden = !project(p, w, h);
      if (b.hidden) continue;
      // Glide to the new side; the stem stays over the building.
      p.slid = Math.abs(p.shift - p.slid) < .5 ? p.shift : p.slid + (p.shift - p.slid) * .25;
      const slid = Math.round(p.slid);
      if (b.slid !== slid) b.style.setProperty('--slid', (b.slid = slid) + 'px');
      b.style.transform = 'translate3d(' + (Math.round(p.left - p.width / 2) + slid) + 'px,' + Math.round(p.top - 58) + 'px,0)';
    }
  }
  updateLanguage();
  return { toggle, tick, lucky, bindLanguage, directory: () => directory(all, homes, card, lang),
    get lang() { return lang; }, get on() { return on; }, get reading() { return panel.open; } };
}
