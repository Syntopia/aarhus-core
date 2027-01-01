// Runs inside the page while the Tour is filmed (scripts/film.mjs puts it there before anything of the game).
// The game does not run by the clock on the wall: each picture is 1/fps after the last, however long it takes to draw, and it is kept only once everything near it is there.
// The sound is worked out the same way, by the same steps, so it fits to the picture.
(() => {
  const O = window.FILM, SECS = 260, HZ = 48000, wall = performance.now.bind(performance), sleep = ms => new Promise(ok => setTimeout(ok, ms));
  let clock = -1, live = false, tape = null; performance.now = () => clock < 0 ? wall() : clock; // the game's own clock
  // the game's sound, played onto a tape
  window.AudioContext = class extends OfflineAudioContext { constructor() { super(2, SECS * HZ, HZ); tape = this; } get state() { return live ? 'running' : 'suspended'; } resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } };
  const halt = t => OfflineAudioContext.prototype.suspend.call(tape, t), on = () => OfflineAudioContext.prototype.resume.call(tape);
  localStorage.setItem('aarhus-look', JSON.stringify(O.look));

  // ---------- is everything here? ----------
  const missing = () => {
    const d = dev, p = d.mode === 'drive' ? d.me : d.walker.p, cam = d.camera.position, S = O.span, off = (t, x, y) => Math.hypot(Math.max(0, Math.abs(t.x + 256 - x) - 256), Math.max(0, Math.abs(t.y + 256 - y) - 256)), clip = d.clips.clips[d.clips.clip];
    if (clip.into && d.nave.state(clip.into) !== 'ready') return 'room'; if (d.nave.inside) return '';
    if (!d.outer.ready(p.x, p.y, S.near - 20)) return 'tiles'; if (d.outer.all.some(t => t.far && t.seen < 2 && off(t, p.x, p.y) < S.sight - 20)) return 'far view';
    if (d.homes.lacks(p.x, p.y, S.homes - 20)) return 'houses'; if (d.maps.busy || d.maps.square.now.some((v, i) => Math.abs(v - d.maps.square.goal[i]) > .5)) return 'maps';
    for (const m of d.sites.all) if (m.state === 1 || m.state === 0 && Math.hypot(m.at[0] - p.x, m.at[1] - p.y) - m.r < m.far * O.far - 20 && [-1, 0, 1].every(a => [-1, 0, 1].every(b => { const t = d.outer.at(m.at[0] + a * m.r, m.at[1] + b * m.r); return !t || t.state === 2; }))) return 'landmark ' + m.id;
    for (const e of d.store.all.values()) if (!e.here) { if (e.busy) return 'shapes'; const s = e.m.geometry.boundingSphere, w = e.m.matrixWorld.elements, x = s.center.x + w[12], y = s.center.y + w[13], z = s.center.z + w[14]; if (Math.hypot(x - cam.x, y - cam.y, z - cam.z) - s.radius < e.far - 5) return 'shapes'; }
    if (d.alive.cast.population?.busy()) return 'people';
    return ''; };

  // ---------- the name, the end and the black, by the film's clock ----------
  const page = document.createElement('canvas'), g = page.getContext('2d'); page.width = O.w; page.height = O.h;
  const seen = { dark: 0, name: 0, card: 0 }, toward = (k, to, secs) => { const d = 1 / O.fps / secs; seen[k] = to > seen[k] ? Math.min(to, seen[k] + d) : Math.max(to, seen[k] - d); return seen[k] * seen[k] * (3 - 2 * seen[k]); };
  // the letters of an element as the browser has laid them out
  const letters = (root, k = 1) => { const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n; (n = walk.nextNode());) { const text = n.data.trim(); if (!text) continue; const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(), s = getComputedStyle(n.parentElement), size = parseFloat(s.fontSize) * k, edge = parseFloat(s.webkitTextStrokeWidth) || 0;
    g.font = `${s.fontWeight} ${size}px ${s.fontFamily}`; g.letterSpacing = (parseFloat(s.letterSpacing) || 0) * k + 'px'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const m = g.measureText(text), y = k === 1 ? b.top + (b.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 : b.bottom - m.fontBoundingBoxDescent;
    g.shadowColor = '#000b'; g.shadowBlur = edge ? 14 : 12; g.shadowOffsetY = edge ? 2 : 1; if (edge) { g.lineWidth = edge; g.strokeStyle = '#10191dd9'; g.strokeText(text, b.left, y); g.shadowColor = 'transparent'; } g.fillStyle = '#fff'; g.fillText(text, b.left, y); g.shadowColor = 'transparent'; } };
  const compose = first => {
    const c = dev.renderer.domElement, name = document.querySelector('#tour b'), dark = document.querySelector('#tourfade'), end = document.querySelector('#ending'), clip = dev.clips.clips[dev.clips.clip];
    g.globalAlpha = 1; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, O.w, O.h);
    const a = dev.clips.black ? (seen.name = 0) : toward('name', +name.style.opacity ? 1 : 0, .7); if (a && !clip.card) { g.globalAlpha = a; letters(name, 1.25); }
    const e = end?.classList.contains('on') && !end.hidden ? toward('card', 1, 1.1) : (seen.card = 0); if (e) { g.globalAlpha = e; letters(end); g.font = '500 17px "Avenir Next", Avenir, sans-serif'; g.letterSpacing = '0px'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#10191dd9'; O.credit.forEach((l, i) => { const y = O.h - 58 + i * 25; g.strokeText(l, O.w / 2, y); g.fillStyle = '#ffffffe6'; g.fillText(l, O.w / 2, y); }); g.textAlign = 'left'; }
    // black: at once when the game says so without a fade
    const to = +dark.style.opacity ? 1 : 0; if (first) seen.dark = 0; else if (dev.clips.black || to && dark.style.transition.startsWith('none')) seen.dark = 1; else { const d = 1 / O.fps / .24; seen.dark = to > seen.dark ? Math.min(1, seen.dark + d) : Math.max(to, seen.dark - d); }
    if (seen.dark) { g.globalAlpha = seen.dark; g.fillStyle = '#000'; g.fillRect(0, 0, O.w, O.h); }
    return g.getImageData(0, 0, O.w, O.h).data; };
  const send = (to, body) => fetch(location.origin + '/film/' + to, { method: 'POST', body }).then(r => { if (!r.ok) throw new Error('the encoder has stopped'); });

  // ---------- the film ----------
  window.film = async () => {
    const said = s => send('say', s), from = wall(); let was = '', calm = 0;
    // all that comes after the start: every house, people, the harbour quarter, the packing of textures
    for (dev.renderer.setAnimationLoop(null); calm < 40 && wall() - from < 180000;) { dev.tick(wall()); await sleep(60); const now = [dev.scene.children.length, dev.store.all.size, dev.homes.waiting, dev.falling.on, performance.getEntriesByName('all houses').length, performance.getEntriesByName('all people').length].join(); calm = now === was && dev.falling.on && performance.getEntriesByName('all people').length ? calm + 1 : 0; was = now; }
    await said(`the town stands after ${Math.round((wall() - from) / 1000)} s`);
    dev.audio.wake(); await sleep(4000); dev.audio.pause = () => {}; /* a wait must not be heard */
    // only the place being filmed is kept in memory, since it can be waited for
    Object.defineProperty(dev.clips, 'next', { get: () => null });
    const post = dev.post, draw = post.render; let blind = false; post.render = (...a) => { if (!blind) return draw.apply(post, a); };
    const widen = dev.maps.tick; dev.maps.tick = (x, y, dt) => widen(x, y, window.PAUSE ? .1 : dt); // the maps of light grow with time, also while the rest waits
    clock = wall(); dev.clips.start(O.from); const start = halt(0), sound = tape.startRendering(); await start;
    let n = 0, clip = -1, begun = false; const slow = {}, step = 1000 / O.fps; window.filmed = { get n() { return n; } };
    for (let t0 = wall(); ;) {
      clock += step; live = true; dev.tick(clock); live = false; if (!dev.clips.on || dev.clips.clip > O.to) break;
      // everything stands still until all is there
      const w = wall(); let lacks = missing(), last = lacks; const fresh = dev.clips.clip !== clip; if (lacks || fresh) { window.PAUSE = 1; if (fresh) dev.maps.again(); blind = true; while ((lacks || fresh && wall() - w < 800 /* light from the shops, which nobody counts */) && wall() - w < 60000) { await sleep(3); dev.tick(clock); last = lacks || last; lacks = missing(); } if (lacks) await said(`! picture ${n}: went on without ${lacks}`); dev.tick(clock); blind = false; for (let i = 0; i < (dev.clips.black ? 2 : 10); i++) dev.tick(clock); window.PAUSE = 0; last = last.split(' ')[0] || 'light'; slow[last] = (slow[last] || 0) + wall() - w; }
      if (dev.clips.clip !== clip) { clip = dev.clips.clip; await said(`${clip + 1} ${dev.clips.clips[clip].name} · ${(n / O.fps).toFixed(1)} s of film · ${Math.round((wall() - t0) / 1000)} s of work · ${Object.entries(slow).map(([k, v]) => k + ' ' + Math.round(v / 1000)).join(', ')}`); }
      if (!begun && dev.clips.black) continue; // the film begins with a picture, not with black
      const data = compose(!begun); if (!begun) seen.dark = 0; begun = true; await send('frame', data); n++;
      const next = halt(n / O.fps); on(); await next; if (n / O.fps > SECS - 1) break;
      if (!(n % 200)) await said(`  ${n} pictures, ${((wall() - t0) / n).toFixed(0)} ms each, ${dev.renderer.info.render.calls} draws, ${(dev.renderer.info.render.triangles / 1e6).toFixed(1)}M triangles, ${dev.homes.here} blocks of houses`);
    }
    on(); const b = await sound, len = Math.round(n / O.fps * HZ), both = new Float32Array(len * 2), l = b.getChannelData(0), r = b.getChannelData(1); for (let i = 0; i < len; i++) { both[i * 2] = l[i]; both[i * 2 + 1] = r[i]; }
    await send('sound', both); return n; };
})();
