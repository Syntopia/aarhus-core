import { steady, note, frame, timer, draw as drawGraph, fpsControl, watchShaders } from './watch.js'; // first, so it hears every error
import { roofs } from './roofs.js';
import * as THREE from 'three';
import { surfaces } from './textures.js';
import { partsLibrary, lettering } from './parts.js';
import { cityMaterial, tilesOf, relief } from './mesh.js';
import { T as townlight, floodBox, lightAll, spillOf } from './light.js';
import { crew, again } from './crew.js';
import { windowFolk } from './windowfolk.js';
import { CAST, person } from './people.js';
import { chimneys, trace, wallColour } from './buildings.js';
import { ground, KERB } from './ground.js';
import { LOW, over } from './over.js';
import { DECK, BEAM, both, deckDist, level, lift, rise, setHills, onDeck, deck, inside } from './levels.js';
import { props } from './props.js';
import { life } from './life.js';
import { magasin } from './magasin.js';
import { landmarks } from './landmarks.js';
import { quarter } from './quarter.js';
import { tram } from './tram.js';
import { cells as gridOf, fetchTown, join as unite, openText, TILE } from './tiles.js';
import { townMaps } from './townmaps.js';
import { homes } from './homes.js';
import { distant, layDistant } from './distant.js';
import { storehouse } from './store.js';
import { aros } from './aros.js';
import { musikhus } from './musikhus.js';
import { busgade } from './busgade.js';
import { passages } from './passages.js';
import { harbour } from './oe.js';
import { navitas } from './navitas.js';
import { railway } from './railway.js';
import { station } from './station.js';
import { bruun } from './bruun.js';
import { docks } from './docks.js';
import { university } from './uni.js';
import { west } from './west.js';
import { marks as handmade } from './marks.js';
import { graves } from './graves.js';
import { boats } from './boats.js';
import { terraces } from './terraces.js';
import { foot as onFoot, solids } from './foot.js';
import { against, blow as struck } from './crash.js';
import { posts as yielding } from './posts.js';
import { PEDAL, footing, grip, hold, steering, thrust, reverse, trip, tumble } from './tyres.js';
import { ride, along as spread, large } from './rides.js';
import { skids } from './skids.js';
import { alarms } from './alarm.js';
import { shatter } from './shatter.js';
import { physics } from './physics.js';
import { reel } from './clips.js';
import { ending } from './ending.js';
import { headlamps } from './headlamps.js';
import { PLACES, START } from './places.js';
import { small, touch, TOUCH_HELP } from './touch.js';
import { air } from './air.js';
import { radio } from './radio.js';
import { atlas } from './map.js';
import { signals } from './signals.js';
import { signposts } from './plates.js';
import { bugReport } from './report.js';
import { passage } from './passage.js';
import { clemens } from './clemens.js';
import { dokk1 } from './dokk1.js';
import { raadhus } from './raadhus.js';
import { hotels } from './hotels.js';
import { vorFrue } from './vorfrue.js';
import { flare, mood } from './look.js';
import { skyline } from './skyline.js';
import { wetRoad } from './wet.js';
import { blow, drift, gustAt } from './wind.js';
import { pennants } from './pennants.js';
import { within } from './tunnels.js';
import { W, hillMap, weatherizeAll, greySky, blueSky, rainfall, litter } from './weather.js';
import { look as createLook, resolution, PRESETS, picture, quality } from './look.js';
import { R as rooms, SHOPS, setGoods } from './rooms.js';
import { operator } from './camera.js';
import { insides } from './inside.js';
import { wards } from './wards.js';
import { overpasses } from './overpass.js';
import { cathedral } from './church.js';
import { aros as museumInside, LEDGES } from './aros-door.js';
import { HALLS } from './halls.js';
import { SALLING } from './rooftop-plan.js';
import { CITY, DLG, DOME, DOMES, HARBOUR, KULBRO, PIER, PRISM, SOUTH } from './sydhavn-plan.js';
import { NAMED, TALL } from './named-plan.js';
import { DOKK } from './ledge.js';
import { BATH } from './havnebad-plan.js';
import { HIP } from './squares-plan.js';
import { FILMSTAIRS } from './filmhus-plan.js';
import { ROUGH, paving, sound } from './sound.js';
import { panel, remembered } from './panel.js';
import { far as further, film, lean, letGo, lighter, redraw } from './lean.js';
import { squeezer, loose } from './squeeze.js';
import { beat, meet, mend, panel as metal, pass as handOver, shift } from './dents.js';
import { CABIN } from './cabin.js';
import { bodyMaterial, carsFrom, repaint, setCarEnv, streetReflection, plates } from './cars.js';
import { showCompilation, waitForPicture } from './loading.js';

const CROWD = 64; // new people sewn while the town is built: about as many as one sees at the start
const $ = s => document.querySelector(s);
function loadCount(n, of) { $('#load-count').textContent = of ? n + '/' + of : ''; }
// Give the browser a chance to paint before starting each block of geometry.
function stage(text, fraction, n, of) {
  LOG.step(text);
  $('#msg').textContent = text; loadCount(n, of);
  $('#bar i').style.width = fraction * 100 + '%';
  return new Promise(resolve => setTimeout(resolve, 20));
}

async function start() {
  const settings = remembered();
  if (new URLSearchParams(location.search).get('quality') === 'low') Object.assign(settings, picture(PRESETS.Low));
  // Wait for the retry choice before allocating graphics buffers. Keep saved preferences intact.
  LOG.graphics(quality(picture(settings)) === 'Low');
  if (await LOG.before === 'low') {
    Object.assign(settings, picture(PRESETS.Low));
    LOG.graphics(true);
  }
  const renderer = new THREE.WebGLRenderer({ antialias: false, reversedDepthBuffer: true, /* fine enough to keep faces a millimetre apart, near and far */ powerPreference: 'high-performance' }), night = { value: 0 }, post = createLook(renderer, settings, night), S = post.s, limit = () => Math.min(devicePixelRatio, S.scale);
  watchShaders(renderer.getContext());
  let adjust = resolution(), pendingScale;
  const sharp = () => { pendingScale = null; adjust = resolution(); renderer.setPixelRatio(limit()); }; sharp(); renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .15, film?.depth || 2600);
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

  // how much stands near the player: metres to the real houses, to what is made by hand, and to the real ground; K: size of the maps in blocks of 256 m (townmaps.js); near, sight: to the tiles of the outer town in full, and as seen from afar (wards.js). For phones and tablets with much memory, for the others, and for those where the game was stopped all the same
  const LEVELS = [{ homes: 220, made: 330, paved: 360, grid: 380, K: 4, near: 420, sight: 1100 }, { homes: 200, made: 300, paved: 330, grid: 380, K: 4, near: 330, sight: 900 }, { homes: 140, made: 200, paved: 260, grid: 380, K: 4, near: 260, sight: 700 }];
  lean.on = !S.fine; lean.packed = S.packed; if (small()) { lean.level = lighter(LOG.last, navigator.deviceMemory >= 8 ? 0 : 1 /* iPhones and iPads do not tell */); S.scale = [1.75, 1.5, 1.25][lean.level]; /* 1 looked coarse on a phone's fine screen; autoScale takes it down where it is too slow */ if (lean.level) { lean.on = true; S.shadowSize = 512; if (lean.level > 1) S.physics = false; } sharp(); } lean.k = !lean.on ? 1 : lean.level ? 4 : 2; const SPAN = lean.on ? LEVELS[lean.level] : { homes: 900, made: Infinity, paved: 1200, grid: 700, K: 6, near: 950, sight: 2300, ...film?.span };
  LOG.set({ settings: `resolution ${S.scale}, fine textures ${S.fine}, compressed ${S.packed}, level ${small() ? lean.level + 1 : 0}`, card: (g => { const i = g.getExtension('WEBGL_debug_renderer_info'); return i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : ''; })(renderer.getContext()) }); renderer.domElement.addEventListener('webglcontextlost', () => { LOG.set({ lostCard: (LOG.run.lostCard || 0) + 1 }); LOG.fail('The browser lost the graphics card'); });
  const squeeze = lean.packed && squeezer(renderer);
  await stage('Loading the map', .05); const packed = await fetchTown((n, of) => { loadCount(n, of); LOG.detail(`tile ${n} of ${of}`); });
  await stage('Unpacking the map', .1);
  // several workers make surfaces, ground, houses and people meanwhile (crew.js). What comes in after the start is added one piece per picture
  let farOff = () => {}; const hillside = [], lowland = [], team = crew(packed, job => LOG.detail('last piece in: ' + job)), late = [], needs = p => Promise.race([team.failed, p]), store = storehouse(); let ready = false; const arrive = f => ready ? late.push(f) : f();
  // The people of people-lab are sewn by a worker of their own while the town is being built, so that those in view stand there in the first picture. Not on phones, where they come after the houses
  const sew = n => import('./people-lab/population.js').then(m => ({ ...m.hire(n), population: m.population })), atMost = (p, ms) => Promise.race([p, new Promise(ok => setTimeout(ok, ms))]);
  let hands = S.characters === 1 && !lean.level ? sew(CROWD) : null; hands?.catch(() => {}); // from the very start: hired later, it was in the way of those who build the houses
  const crowd = []; let join = p => crowd.push(p); let left = CAST.length, allHere; const folk = new Promise(ok => { allHere = ok; }); team.people(CAST, p => { if (!p.error) join(p); if (!--left) allHere(); });
  const COUNT = packed.city.tiles, city = unite(packed.city, await Promise.all(packed.tiles.map(t => openText(t.text)))), [GW, GH, CELL] = city.grid, [X0, Y0] = city.frame, cells = await gridOf(packed.tiles, COUNT, city.grid), home = START, NEAR = 330;
  // the ground comes in tiles too, nearest first; the start needs those within NEAR metres
  const soils = Array.from({ length: COUNT[0] * COUNT[1] }, (_, k) => [Math.hypot(Math.max(0, Math.abs(X0 + (k % COUNT[0] + .5) * TILE - home.x) - TILE / 2), Math.max(0, Math.abs(Y0 + ((k / COUNT[0] | 0) + .5) * TILE - home.y) - TILE / 2)), k]).sort((a, b) => a[0] - b[0]), soil = []; let lay = d => soil.push(d); const under = new Set(soils.filter(e => e[0] < NEAR).map(e => e[1])); let paved; const firm = new Promise(ok => { paved = ok; }), earth = team.ground(soils.map(e => e[1]), d => lay(d));
  if (city.hills) { setHills(city.hills); hillMap(city); } const solid = solids(city); solid.add(DLG.tall); solid.add(DOME.tall); solid.add(TALL); const world = {
    block: [],
    // up = on the upper level, which only matters where a street passes over another (levels.js)
    dist(x, y, up) { if (up && both(x, y)) return deckDist(x, y); const u = (x - X0) / CELL - .5, v = (y - Y0) / CELL - .5;return (cells.smooth(u, v) - 128) / 16; },
    grad(x, y, up) { const e = .6, a = this.dist(x + e, y, up) - this.dist(x - e, y, up), b = this.dist(x, y + e, up) - this.dist(x, y - e, up), l = Math.hypot(a, b) || 1; return [a / l, b / l]; },
    lift, level, both,
    slope(x, y, h, l, up) { const c = Math.cos(h) * l / 2, s = Math.sin(h) * l / 2; return Math.atan2(lift(x + c, y + s, up) - lift(x - c, y - s, up), l); },
    height(x, y, up) { if (up && both(x, y)) return lift(x, y, true) + KERB; const z = lift(x, y, up), k = cells.kind(Math.floor((x - X0) / CELL), Math.floor((y - Y0) / CELL)); return z + (k === 0 ? 0 : k === 4 ? KERB * .6 : KERB); },
  };
  await stage('Laying bricks and paving', .14); const tex = surfaces(renderer);
  await stage('Making windows, doors and shopfronts', .17); const lib = partsLibrary(renderer), letters = lettering([...city.buildings.flatMap(b => b.w.flatMap(w => (w[7] || []).map(s => s[1]))), ...city.whole.words], renderer, [...city.buildings.flatMap(b => b.w.flatMap(w => (w[8] || []).map(p => (p[2] ? '@' : '#') + p[1]))), ...city.props.names.map(p => '@' + p[3])]);
  const mat = cityMaterial({ ...tex, sheet: lib.colour, mask: lib.mask, letters: letters.tex, night });
  // ---------- light ----------
  const sky = blueSky(); scene.add(sky); const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(S.shadowSize, S.shadowSize); Object.assign(sun.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 10, far: 420 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xbfd4e6, 0x6e6658, .35); scene.add(hemi); const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(), dir = new THREE.Vector3(); let env, carEnvRT; const town = streetReflection();
  const spots = Array.from({ length: lean.on ? 1 : 6 }, () => { const l = new THREE.PointLight(0xffc98f, 0, 22, 1.6); scene.add(l); return l; }), beam = headlamps(scene);
  const TIMES = [{ n: 'day', car: .42, fill: 1, el: 38, az: 222, sun: 3.7, col: 0xfff0da, env: .8, ex: .74, top: [.13, .29, .62], low: [.52, .67, .83], glow: [1, .95, .86], fog: 0xa9bfd2, hemi: .1, flare: 1.9 }, { n: 'evening', car: .34, fill: .85, el: 9, az: 262, sun: 3.4, col: 0xffa258, env: .85, ex: .9, top: [.15, .21, .40], low: [.72, .46, .30], glow: [1.15, .62, .28], fog: 0xb08f78, hemi: .1, night: .35, flare: 1.5 }, { n: 'night', car: 1, el: -7, az: 285, sun: .10, col: 0x9fb2d8, env: .9, ex: 1.25, top: [.010, .016, .034], low: [.062, .050, .046], glow: [.03, .024, .022], fog: 0x1c1a1e, hemi: .3, night: 1 }, { n: 'sunrise', car: .34, fill: .85, el: 7, az: 112, sun: 3, col: 0xffb27c, env: .95, ex: 1.08, top: [.17, .25, .45], low: [.78, .54, .42], glow: [1.1, .66, .40], fog: 0xb79c94, hemi: .12, night: .22, flare: 1.4 }]; let time = 0, wx = 3; /* the game starts on wet roads under a clear sky */
  // the same three times under cloud; the usual Danish weather, so the game starts here
  const GREY = [{ sun: .34, col: 0xe8edf2, env: 1, car: .8, fill: .8, hemi: .24, ex: .9, fog: 0xb0b6bb, top: [.60, .64, .68], low: [.47, .50, .53], lit: .75 }, { sun: .12, col: 0xffc79c, el: 12, env: 1, car: .8, fill: .8, hemi: .2, ex: 1.12, fog: 0x67686f, night: .7, top: [.13, .145, .19], low: [.20, .175, .17], lit: .2 }, { fog: 0x15171c, top: [.012, .013, .018], low: [.032, .027, .024], lit: .025 }, { sun: .14, col: 0xffd2b0, el: 10, env: 1, car: .8, fill: .8, hemi: .2, ex: 1.1, fog: 0x7c7f86, night: .5, top: [.20, .22, .27], low: [.27, .24, .24], lit: .28 }], SKIES = ['Overcast', 'Rain', 'Clear', 'Clear, wet roads'], dome = greySky(), rain = rainfall(); scene.add(dome, rain);
  // the mean light on a street at those times, clear and under cloud, measured at seven places: what the eye is used to (look.js)
  const KEYS = [[.145, .086, .034, .12], [.153, .062, .026, .08]];
  let haze, gfx, shownLook = null, horizon = Infinity;
  // ---------- what a time and a weather look like, as plain numbers, so that two of them can be mixed ----------
  const rgb = c => new THREE.Color(c).toArray(), blend = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
  const lookOf = (i, w) => { const grey = w < 2, t = grey ? { ...TIMES[i], ...GREY[i] } : TIMES[i], G = GREY[i], T = TIMES[i], dim = w === 1 ? .8 : 1, dark = i === 2;
    return { i, w, el: t.el, az: t.az, sun: dark ? 0 : t.sun, moon: dark ? t.sun : 0, col: rgb(t.col), dark: dark ? 1 : 0, env: t.env, ex: t.ex, car: t.car, fill: t.fill ?? t.car, hemi: t.hemi, night: t.night || 0, flare: t.flare || 1, fog: rgb(t.fog), deep: i ? [1, 1, 1] : [.62, .82, 1.12], key: KEYS[grey ? 1 : 0][i], near: w === 1 ? 40 : grey ? 110 : 140, far: w === 1 ? 750 : !grey && i === 3 ? 2100 : 1500, top: grey ? G.top.map(v => v * dim) : t.top, low: grey ? G.low.map(v => v * dim) : t.low, skyTop: T.top, skyLow: T.low, glow: T.glow, veil: grey ? 1 : 0, lit: G.lit, wet: [.8, 1, 0, .9][w], rain: w === 1 ? 1 : 0, drop: [.95, .35, .12, .4][i], gale: w }; };
  // k = 0 is a, 1 is b. Below the horizon the sun keeps to the side where it set, or where it will rise; the moon takes over when both are out
  const mixLook = (a, b, k) => { const m = {}; for (const q in a) m[q] = blend(a[q], b[q], k); const near = k < .5 ? a : b; m.i = near.i; m.w = m.gale = near.w; if (a.dark !== b.dark) { const d = m.dark, day = a.dark ? b : a, moon = a.dark ? a : b; m.az = day.az; m.sun = day.sun * Math.max(0, 1 - d * 2); m.moon = moon.moon * Math.max(0, d * 2 - 1); m.col = d < .5 ? day.col : moon.col; } return m; };
  const heavens = [0, 0]; let turn = 0, shown = -1;
  const seen = L => { const u = sky.material.uniforms; u.top.value.set(...L.skyTop).multiply(tmpV.fromArray(L.deep)); u.low.value.set(...L.skyLow).multiply(tmpV); }; // the sky one looks at is a deeper blue by day than the one that lights the street, as in the photos
  // mirrors: 0 = both at once, 1 or 2 = only one of them, to spread the work over two pictures
  function mirrors(L, which) {
    note('scene', 'Sky and its reflections redrawn');
    const u = sky.material.uniforms, town3 = L.i === 3 ? 1 : L.i, key = town3 + (L.veil > .5 ? 10 : 0); if (shown !== key) { shown = key; town.show(town3, L.veil <= .5); }
    const shine = dome.material.uniforms.shine, was = shine.value; shine.value = 1; u.disc.value = 0; u.top.value.set(...L.skyTop); u.low.value.set(...L.skyLow); for (const k of ['top', 'low']) { const v = u[k].value, m = (v.x + v.y + v.z) / 3; v.lerp(tmpV.set(m, m, m), .42); } // what falls into the shade is less blue than the sky itself
    envScene.add(sky, dome); if (which !== 2) { const old = env; env = pm.fromScene(envScene, 0, .1, 5000); old?.dispose(); scene.environment = env.texture; } if (which !== 1) { const old = carEnvRT; envScene.add(town.group); carEnvRT = pm.fromScene(envScene, 0, .1, 5000); envScene.remove(town.group); old?.dispose(); setCarEnv(carEnvRT.texture, L.car, L.fill); } scene.add(sky, dome); u.disc.value = 1; shine.value = was; seen(L);
  }
  const tmpV = new THREE.Vector3(), mirrorCars = () => setCarEnv(carEnvRT.texture, shownLook.car, shownLook.fill); // for those that are made after the sky
  function showLook(L, all = true) {
    shownLook = L; W.wTop.value.set(...L.top); W.wLow.value.set(...L.low); W.wLit.value = L.lit; W.wWet.value = L.wet; W.wRain.value = L.rain; rain.visible = L.rain > .01; rain.userData.colour.value.setScalar(L.drop); const u = sky.material.uniforms; sky.visible = L.veil < .999; dome.visible = L.veil > .001; dome.material.transparent = sky.visible && dome.visible; dome.material.uniforms.veil.value = L.veil; dome.material.uniforms.shine.value = 1.6 - .6 * L.dark;
    const el = L.el * Math.PI / 180, az = L.az * Math.PI / 180; dir.set(Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az)); u.night.value = L.dark; seen(L); u.glow.value.set(...L.glow); u.sun.value.copy(dir); flare.value = L.flare;
    if (all) { heavens[0] = heavens[1] = L; mirrors(L, 0); } else { const d = Math.max(...['veil', 'night', 'env', 'rain'].map(q => Math.abs(L[q] - (heavens[turn]?.[q] ?? 9))), ...L.top.map((v, i) => 2 * Math.abs(v - (heavens[turn]?.top?.[i] ?? 9)))); if (d > .035) { heavens[turn] = L; mirrors(L, turn + 1); } turn = 1 - turn; }
    scene.environmentIntensity = L.env; sun.color.fromArray(L.col); sun.intensity = L.sun + L.moon; hemi.intensity = L.hemi; night.value = L.night; mood.key.value = L.key; renderer.toneMappingExposure = L.ex; scene.fog ??= new THREE.Fog(0); scene.fog.color.fromArray(L.fog); haze = [L.near, L.far]; applyFog(); W.wNight.value = L.night; if (L.dark > .5) dir.set(.4, .8, .3).normalize(); else if (dir.y < .035) { dir.y = .035; dir.normalize(); } beam.power = 1500 * L.night;
  }
  let airs = null; // the panel for both (air.js)
  function setTime(i) { tour?.free(true); if (time !== i) note('you', 'Time of day: ' + TIMES[i].n); time = i; ease = null; showLook(lookOf(i, wx)); label(); }
  // A shorter horizon saves most of the distant geometry at street level.
  // Open the view again as the camera rises. Turning haze down also extends the view.
  function applyFog() {
    const k = Math.max(.02, S.fog);
    scene.fog.near = haze[0] / k;
    scene.fog.far = Math.min(haze[1], horizon) / k;
    const far = lean.on ? Math.min(2600, Math.max(horizon, scene.fog.far) + 60) : film?.depth || 2600;
    if (camera.far !== far) { camera.far = far; camera.updateProjectionMatrix(); }
  }
  function label() { $('#sky').textContent = SKIES[wx] + ', ' + TIMES[time].n; airs?.sync(); gfx?.sync(); }
  const setWeather = i => { tour?.free(true); wx = i; note('you', 'Weather: ' + SKIES[i]); setTime(time); };
  let tour = null, ease = null; // ease = on the way back from the tour's sky to one's own
  const glass = () => { rooms.uGlass.value = S.glass; rooms.uRooms.value = CABIN.on.value = S.rooms ? 1 : 0; townlight.uCity.value = S.city; townlight.uGlowK.value = S.spill * 1.6; relief.uRelief.value = S.relief;
    if (lean.on && Boolean(mat.defines.NO_ROOMS) !== !S.rooms) {
      if (S.rooms) delete mat.defines.NO_ROOMS; else mat.defines.NO_ROOMS = 1;
      mat.needsUpdate = true;
    } }; glass();

  // Link the first materials while the remaining districts and cars are built.
  // Use the real lights, fog, reflections, shader patches and HDR target from the start.
  sun.castShadow = S.shadows;
  setTime(0);
  const compiling = [];
  let compileError;
  function prepare(...parts) {
    for (const g of parts) weatherizeAll(g.group, mat);
    mirrorCars();
    const batch = new THREE.Group();
    // Three counts lights in both the batch and the target scene. Borrow only
    // renderable objects, leaving their parents (and the lights) in the scene.
    for (const g of parts) g.group.traverse(o => { if (o.material) batch.children.push(o); });
    lightAll(batch);
    compiling.push(post.compile(scene, camera, batch).catch(e => { compileError ??= e; }));
  }
  // Join the early batches before the first draw. Low defers that draw until traffic is ready.
  async function finishCompilation() {
    await showCompilation(renderer, Promise.all([...compiling, post.compile(scene, camera)]), loadCount);
    compiling.length = 0;
    if (compileError) throw compileError;
  }
  await stage('Building the old town', .2, 1, 5); const asMapped = city.buildings.map(trace); const bridge = clemens(city, mat, night); scene.add(bridge.group); world.block.push(...bridge.block);
  const sights = landmarks(city, mat, night); scene.add(sights.group); world.block.push(...sights.block);
  const oldTown = quarter(city, mat, night, world); scene.add(oldTown.group); world.block.push(...oldTown.block); const strung = pennants([...oldTown.bunting, ...bridge.banners]); weatherizeAll(strung.group, mat); scene.add(strung.group); const underpass = passage(city, mat, night, world); scene.add(underpass.group); world.block.push(...underpass.block); const letbane = tram(city, mat, night, world); scene.add(letbane.group); world.block.push(...letbane.block);
  // The underpass supplies two scene lights. Include them from the first compile.
  prepare(bridge, sights, oldTown, underpass, letbane);
  await stage('Building the waterfront', .28, 2, 5);
  const library = dokk1(city, mat, night); scene.add(library.group); const museum = aros(city, mat, night); scene.add(museum.group); world.block.push(...museum.block); const music = musikhus(city, mat, night); scene.add(music.group); world.block.push(...music.block); const busway = busgade(city, mat, night); scene.add(busway.group); world.block.push(...busway.block); const ways = passages(city, mat, night); scene.add(ways.group);
  prepare(library, museum, music, busway, ways);
  await stage('Building the harbour and campus', .36, 3, 5);
  const islands = harbour(city, mat, night); scene.add(islands.group); const triangles = navitas(city, mat, night); scene.add(triangles.group); world.block.push(...triangles.block); const campus = university(city, mat, night); scene.add(campus.group); world.block.push(...campus.block); const museumWest = west(city, mat, night, world); world.block.push(...museumWest.block); const cemetery = graves(city); world.block.push(...cemetery.block); const marina = boats(city, mat); scene.add(marina.group); const roofTops = terraces(city, mat); scene.add(roofTops.group); world.block.push(...islands.block); const katolsk = vorFrue(city, mat, night); scene.add(katolsk.group); const hall = raadhus(city, mat, night); scene.add(hall.group); world.block.push(...hall.block); const inns = hotels(city, mat, night); scene.add(inns.group); world.block.push(...inns.block); world.block.push(...library.block); city.standers = [...letbane.standers, ...library.standers, ...music.standers];
  prepare(islands, triangles, campus, marina, roofTops, katolsk, hall);
  // Aarhus H and what lies around it (src/rail-plan.js). far = beyond this one does not see it from street level
  world.kind = (x, y) => cells.kind(Math.floor((x - X0) / CELL), Math.floor((y - Y0) / CELL));
  await stage('Building the station district', .44, 4, 5);
  const south = [[railway, 520], [station, 560], [bruun, 900], [docks, 1500]].map(([make, near]) => { const far = near * further; const g = make(city, mat, night, world); scene.add(g.group); world.block.push(...g.block); g.far = far; return g; }), trains = south[0];
  for (const b of city.buildings) if (HARBOUR.includes(b.id) || SOUTH.includes(b.id) || CITY.includes(b.id) || PIER.includes(b.id) || DOMES.includes(b.id) || PRISM.includes(b.id) || Object.values(NAMED).some(h => h.ids.includes(b.id))) { b.skip = () => true; b.noRoof = true; } // drawn by mindet.js, sydhavn.js, citytower.js, dlg.js, domen.js, prismet.js and the houses of named-plan.js, which come once the town stands
  if (city.hills.over) for (const m of overpasses(city.hills.over, mat)) scene.add(m); // raised streets of the outer town
  const posts = signposts(city, letters.at, night); world.block.push(...posts.block);
  const tops = roofs(city, mat); scene.add(tops.group); const maps = townMaps({ renderer, city, cells, walls: new Map(city.buildings.map((b, i) => [b, wallColour(b, i)])), K: SPAN.K, daylight: lean.on ? 96 : undefined });
  // the houses, nearest first. The game starts when those within NEAR metres stand and the rest follows while one drives
  const crowns = skyline(), light = g => { weatherizeAll(g, mat); lightAll(g); return g; }, changes = city.buildings.flatMap((b, i) => b.skip || trace(b) !== asMapped[i] ? [{ ...b, i, skip: b.skip ? b.w.flatMap((w, k) => b.skip(w) ? [k] : []) : [] }] : []), plainly = lean.level ? null : team.distant(changes); scene.add(crowns.group);
  prepare(...south);
  await stage('Preparing distant buildings', .51, 5, 5);
  const rest = await needs(earth), plain = distant(lean.level ? layDistant(city) /* a tenth of a second here; a worker would open the whole town once more for it, and a phone has not the memory */ : await needs(plainly), rest.plains, SPAN); scene.add(plain.group); let dark = false;
  const town1 = homes({ scene, city, count: COUNT, mat, store, team, arrive, plain, reach: SPAN.homes, near: NEAR, home, added: m => farOff(m), removed: m => { for (const l of [hillside, lowland]) { const i = l.findIndex(e => e[0] === m); if (i >= 0) l.splice(i, 1); } }, crowns(bits, t) { const l = crowns.add(bits); for (const m of l) light(m); if (t) { maps.shine(t.x, t.y); dark = true; } return l; }, uncrown: l => crowns.remove(l) }), standing = town1.standing, everyHouse = town1.every; town1.told = (n, of) => LOG.detail(`houses ${n} of ${of}`);
  town1.begin({ parts: lib.parts, letters: letters.at, changes, stacks: chimneys(city) });
  await stage('Planting trees and parking bikes', .55); const things = props(city, night); scene.add(things.group); world.block.push(...things.block); things.lights.push(...bridge.lights, ...library.lights, ...hall.lights, ...music.lights, ...south.flatMap(g => g.lamps));
  const shop = magasin(city, night); scene.add(shop.group);
  prepare(things, shop, crowns);
  await stage('Working out the light', .6); floodBox(city); maps.fill(home.x, home.y);
  const mess = litter(city, world); scene.add(mess.group, drift());

  // While the workers are still building, the graphics card gets the pictures and shaders of what stands already. Left to the first picture this would stop the game for a second or two
  const toCard = o => o.traverse(o => { for (const m of [o.material].flat()) if (m) for (const k in m) if (m[k]?.isTexture && m[k].image && !m[k].isRenderTargetTexture) renderer.initTexture(m[k]); });
  await stage('Preparing street surfaces', .63, 1, 3);
  tex.fill(await team.take('surfaces'));
  await stage('Preparing shop windows', .65, 2, 3);
  setGoods(await team.take('goods'));
  await stage('Uploading textures', .67, 3, 3);
  for (const t of [tex.surf, tex.norm, lib.colour, lib.mask, letters.tex, rooms.uGoods.value]) renderer.initTexture(t);
  // Low draws just once, after the camera, traffic and distance limits are in place.
  if (!lean.on) { await stage('Compiling city shaders', .69); toCard(scene); const p = START; camera.position.set(p.x, 3 + lift(p.x, p.y), -p.y); camera.lookAt(p.x + Math.cos(p.h) * 9, 1 + lift(p.x, p.y), -p.y - Math.sin(p.h) * 9); lightAll(scene); things.tick(0, camera); plain.tick(camera.position); await finishCompilation(); await stage('Drawing the city', .74); post.render(scene, camera); }

  await stage('Preparing vehicles', .76, 1, 3);
  const garage = carsFrom(await team.take('cars'));
  await stage('Setting up traffic and people', .81, 2, 3);
  const alive = life(city, world, garage, things.solid, night); alive.cast.modern = S.characters === 1; if (alive.cast.modern) rooms.uFolk.value = -1; scene.add(alive.group); alive.agents.rail = letbane; { const l = alive.agents.lights = signals(city, night, things.put, things.solid); scene.add(l.group); const b = []; things.lightPosts(city.props.signals, city.props.men, l.standing, b); things.block.push(...b); world.block.push(...b); } const splash = wetRoad(alive.types, night); scene.add(splash.group); mirrorCars();
  let bent = null; const hits = new Map(), hitAt = b => Math.floor(b[0] / 6) + ',' + Math.floor(b[1] / 6); hits.add = l => { for (const b of l) { const q = hitAt(b); hits.has(q) || hits.set(q, []); hits.get(q).push(b); } }; hits.remove = (l, broke) => { if (!broke) bent?.forget(l); for (const b of l) { const q = hitAt(b), at = hits.get(q), i = at ? at.indexOf(b) : -1; if (i < 0) continue; at.splice(i, 1); if (!at.length) hits.delete(q); } }; hits.add(world.block); hits.near = (x, y) => hits.get(Math.floor(x / 6) + ',' + Math.floor(y / 6)); alive.agents.things = hits; // people on foot walk round these: manners.js

  // ---------- the car ----------
  // The player's car can be of any type: `wear` puts on its body, wheels, colour, damage and numbers (rides.js). A body is made the first time it is needed and then kept
  let model, axF, axB, paintMat, tags, harm; const car = new THREE.Group(), shell = new THREE.Group(); car.add(shell);
  const bodies = {}, bodyOf = type => bodies[type] ||= (() => { const m = alive.types[type], paint = bodyMaterial(m.t, m.art, night), group = new THREE.Group(), q = new THREE.Mesh(m.near, paint); q.castShadow = q.receiveShadow = true; q.customDepthMaterial = paint.userData.shadow; const tags = plates(m); for (const p of tags) p.userData.at = p.position.clone(); group.add(q, ...tags);
    lightAll(group); mirrorCars(); return { model: m, paint, tags, group, ride: ride(type, m.t), wheel: [m.wheel, m.wheel.clone().rotateY(Math.PI)], blob: type === 'hatch' ? alive.blobGeo : new THREE.PlaneGeometry(m.t.L * (m.t.big ? 1.08 : 1.12), m.t.W * 1.4).rotateX(-Math.PI / 2).translate(0, .025, 0), ready: post.warm(group, scene, camera) }; })();
  // damage: dents.js. A blow of so many m/s at a place in the town; the plates go with the metal
  const bendTags = () => { for (const p of tags) { const a = p.userData.at, d = shift(harm, a.x, a.y, a.z), [l, k] = [-.2, .2].map(z => shift(harm, a.x, a.y, z)[0]); p.position.set(a.x + d[0], a.y + d[1], a.z + d[2]); p.visible = Math.abs(l - k) + Math.abs(d[0] - (l + k) / 2) < .012; /* bent: the one drawn on the body shows, which follows the metal */ } }, repair = () => { mend(harm); mine.dark = 0; bendTags(); };
  const dent = (px, py, v, o) => {
    const c = Math.cos(me.h), s = Math.sin(me.h), x = px - me.x, y = py - me.y;
    const broke = beat(harm, x * c + y * s, x * s - y * c, v, { time: performance.now() / 1000, ...o });
    if (broke.has('glass')) audio.impact('carGlass', v, px, py);
    mine.dark = harm.lamps; bendTags();
  };
  // me and another car: a parked one or one in traffic. Both share the blow, where they touch
  const crumple = (v, o) => {
    if (!o?.harm || v < .3) return;
    alarm.start(o, v);
    const at = o.own ? o.at || { x: o.x, y: o.y, h: o.a } : o, p = o.harm();
    const q = meet({ x: me.x, y: me.y, h: me.h, L: model.t.L, W: model.t.W }, { x: at.x, y: at.y, h: at.h, L: p.t.L, W: p.t.W });
    if (!q) return;
    const time = performance.now() / 1000;
    const ours = beat(harm, q[0], q[1], v * .6, { time, r: .62 }), theirs = beat(p, q[2], q[3], v * .6, { time, r: .62 });
    if (ours.has('glass') || theirs.has('glass')) audio.impact('carGlass', v, at.x, at.y);
    if (o.type) o.dark = p.lamps;
    mine.dark = harm.lamps; bendTags();
  };
  const mine = { type: 'hatch' }; alive.agents.mine = mine; alive.dress(() => { lightAll(alive.group); mirrorCars(); });
  const wheels = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([f, s]) => { const g = new THREE.Group(), w = new THREE.Mesh(alive.types.hatch.wheel, alive.wheelMat); w.castShadow = true; g.add(w); car.add(g); return { g, w, f, s }; });
  scene.add(car); const blob = new THREE.Mesh(alive.blobGeo, alive.blobMat); blob.position.y = .02; car.add(blob); const marks = skids(scene);
  // what a hard knock sets off: the alarm of a parked car (alarm.js), a shop window in pieces (shatter.js)
  const alarm = alarms(), windows = shatter({ scene, world, shops: SHOPS, phone: lean.on }), smash = (x, y, v, p = null /* a bus shelter */, down = false) => { const what = p ? windows.shelter(p, x, y, v, down) : windows.hit(x, y, v) || windows.shelter(null, x, y, v) || (p = v > 2 && world.block.find(b => b[5]?.kind.shape === 'hut' && !b[5].broken && Math.hypot(b[0] - x, b[1] - y) < 1.6)?.[5]) && windows.shelter(p, x, y, v); if (what) audio.impact(what === 'break' ? 'pane' : 'crack', v, x, y); }; alive.agents.alarms = alarm.on;
  const me = { x: 0, y: 0, h: 0, v: 0, side: 0, steer: 0, yaw: 0, acc: 0, z: 0, pitch: 0, roll: 0, spin: 0 };
  const wear = o => { const b = bodyOf(o.type); shell.clear(); shell.add(b.group); model = b.model; axF = model.t.f; axB = model.t.b; paintMat = b.paint; tags = b.tags; me.ride = b.ride; paintMat.color.set(o.colour); const u = paintMat.userData.u; u.mine.value = 0; u.says.value = o.sign || 0; harm = metal(model.t, r => { u.mine.value = r; }); harm.firm = true; if (o.harm) handOver(o.harm, harm); wheels.forEach(({ g, w, f, s }) => { w.geometry = b.wheel[s < 0 ? 1 : 0]; g.position.set(f > 0 ? axF : axB, model.r, s * model.z); }); blob.geometry = b.blob; mine.type = o.type; mine.dark = harm.lamps; me.blue = !!o.call; mine.blue = mine.call = !!(o.call && model.t.blues); /* at once: the traffic looks before the next picture has set them, and a bus has no blue lamps */ bendTags(); }; wear({ type: 'hatch', colour: '#8f1214' });
  // Into another car (alive.take in life.js). The one so far stays behind where it stands, with its colour and its dents
  const drop = (items, block) => { for (const t of items) alarm.on.delete(t); falling.remove(items, block); hits.remove(block); if (!block.length) return; const gone = new Set(block); let n = 0; for (const b of world.block) if (!gone.has(b)) world.block[n++] = b; world.block.length = n; };
  const swap = q => { const old = { type: me.ride.type, colour: paintMat.color.clone(), x: me.x, y: me.y, h: me.h, up: me.up, harm, sign: paintMat.userData.u.says.value }, got = alive.take(q, drop), left = alive.leave(old, drop); falling.add([left], left.block); hits.add(left.block); world.block.push(...left.block); wear(got); Object.assign(me, { x: got.x, y: got.y, h: got.h, up: level(got.x, got.y, got.up), z: world.height(got.x, got.y, got.up), v: 0, side: 0, w: 0, over: null, pedal: 0, steer: 0, shaken: 0, fresh: true }); note('you', 'Took a ' + me.ride.name); };
  // what one could get into from where one stands, unless one's own car is nearer
  const inReach = () => { if (mode !== 'walk' || tour?.on || nave.inside || nave.ledge) return null; const p = walker.p, c = Math.cos(me.h), s = Math.sin(me.h), dx = p.x - me.x, dy = p.y - me.y, own = Math.hypot(Math.max(0, Math.abs(dx * c + dy * s) - model.t.L / 2), Math.max(0, Math.abs(dy * c - dx * s) - model.t.W / 2)), q = alive.beside(p.x, p.y, p.up, 2.4); return q && q.d < own ? q : null; };
  const getIn = () => { const q = inReach(); if (q?.moving) return offer(q); if (q) swap(q); setMode('drive'); };
  const offer = q => { const e = $('#take'), t = !q ? '' : q.moving ? 'It must stop first' : `${fingers.on ? '' : 'E: '}${fingers.on ? 'Take' : 'take'} this ${bodyOf(q.type).ride.name}`; if (e.textContent !== t) e.textContent = t; e.hidden = !t; };
  // the outer town: its tiles come and go. abroad: their streets
  let outer = null, abroad = []; const named = city.roads.filter(r => r.n), nearest = (x, y, l = abroad.length ? named.concat(abroad.filter(r => r.n && Math.abs(r.g[0][0] - x) < 400 && Math.abs(r.g[0][1] - y) < 400)) : named) => { let b = [1e9]; for (const r of l) for (let i = 1; i < r.g.length; i++) { const a = r.g[i - 1], c = r.g[i], dx = c[0] - a[0], dy = c[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), X = a[0] + dx * u, Y = a[1] + dy * u, d = Math.hypot(x - X, y - Y); if (d < b[0]) b = [d, r, X, Y, Math.atan2(dy, dx)]; } return b; };
  const drivable = city.roads.filter(r => !/footway|path|cycleway/.test(r.k) && r.w >= 4), clear = (x, y, up) => world.dist(x, y, up) > 1.6 && !(world.block.some(b => Math.hypot(b[0] - x, b[1] - y) < b[2] + 2 && !(b[3] !== undefined && !!b[3] !== !!up)));
  // spots 4 m apart on every street, worked out once. Looked through in rings, so that only those near by need sorting
  let along = null, beyond = null; const spots4 = l => l.flatMap(r => r.g.slice(1).flatMap((b, i) => { const a = r.g[i], n = Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / 4 | 0); return Array.from({ length: n }, (_, k) => { const t = (k + .5) / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0]), r.u, r.n]; }); })), canDrive = r => !/footway|path|cycleway|service|track/.test(r.k) && r.w >= 4 || r.k === 'service' && !!r.n && r.w >= 3 /* a lane with a name, as at the marina */, spotsOf = () => { along ||= spots4(drivable); beyond ||= spots4(abroad.filter(canDrive)); return beyond.length ? along.concat(beyond) : along; };
  const go = (x, y, face, name) => { const all = spotsOf().filter(p => !name || p[4] === name).map(p => [Math.hypot(p[0] - x, p[1] - y), p]); let c = null; for (let from = -1, to = 40; !c && from < 1e5; from = to, to *= 4) c = all.filter(e => e[0] > from && e[0] <= to).sort((p, q) => p[0] - q[0]).find(([, p]) => clear(p[0], p[1], p[3]))?.[1]; if (c) park(c, face); else if (name) go(x, y, face); /* never nothing: the nearest street, if not the one named */ }; const park = (c, face) => { repair(); Object.assign(me, { x: c[0], y: c[1], h: c[2], up: level(c[0], c[1], c[3]), v: 0, side: 0, w: 0, over: null, pedal: 0, steer: 0, fresh: true }); if (face !== undefined && Math.cos(me.h - face) < 0) me.h += Math.PI; snap = true; for (const a of alive.agents.cars) if (a.p && Math.hypot(a.x - me.x, a.y - me.y) < 16) a.p = null; };
  let snap = true, view = 0; park([START.x, START.y, START.h]);
  // ---------- driving, walking or flying ----------
  let mode = 'drive', list = null, report = null; const walker = onFoot({ world, hits, solid, frame: (([a, b, c, d]) => [X0 + a * TILE, Y0 + b * TILE, X0 + c * TILE, Y0 + d * TILE])(city.whole.bounds), car: me, cars: alive.agents.cars, wrecks: () => alive.agents.wrecks, canvas: renderer.domElement, active: () => mode !== 'drive' && !tour?.on, S, step: p => audio.step(floor(p.x, p.y), p.covered ? 0 : W.wWet.value, p.v) }), who = () => mode === 'drive' ? me : walker.p;
  const HELP = { drive: [['W A S D', 'or arrows, drive'], ['Space', 'handbrake'], ['C', 'camera'], ['Mouse', 'drag to look around'], ['R', 'back to the road, car mended']], walk: [['W A S D', 'walk'], ['Shift', 'run'], ['Space', 'jump'], ['E', 'into the car beside you, or your own'], ['Mouse', 'click, then look around'], ['← →', 'turn'], ['R', 'back to the street']], fly: [['W A S D', 'fly where you look'], ['Space', 'up'], ['Q', 'down'], ['Shift', 'faster'], ['Mouse', 'click, then look around'], ['← →', 'turn']] };
  // the small icons at the top right
  const tool = n => $(`#tools [data-do=${n}]`), help = (on = $('#keys').hidden) => { $('#keys').hidden = !on; if (on) airs?.open(false); tool('help').setAttribute('aria-expanded', on); }, hush = () => { if (S.sound) { muted = S.sound; S.sound = 0; } else S.sound = muted || .7; gfx?.keep(); }, heard = () => { const off = !S.sound, b = tool('sound'); if (b.classList.contains('off') !== off) { b.classList.toggle('off', off); b.setAttribute('aria-label', off ? 'Turn the sound on' : 'Turn the sound off'); } };
  const wireless = radio({ changed: on => { tool('radio').classList.toggle('off', !on); tool('radio').setAttribute('aria-pressed', on); note('you', on ? 'Radio on' : 'Radio off'); } });
  const fpsDisplay = fpsControl(tool('fps'), $('#fps'));
  const cycleFps = () => {
    if (fingers.on) return;
    if (gfx?.open && innerWidth <= 700) gfx.toggle(false);
    fpsDisplay.cycle();
  };
  const graphics = () => {
    if (fingers.on) return;
    walker.free(); if (list.open) list.toggle(false);
    gfx?.toggle();
  };
  tool('full').hidden = !document.fullscreenEnabled; addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; tool('full').classList.toggle('off', on); tool('full').setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen'); }); const whole = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  airs = air({ el: $('#air'), button: tool('air'), opened: () => help(false), rows: [['Time', TIMES.map(t => t.n), [3, 0, 1, 2], () => time, setTime], ['Weather', SKIES, [2, 3, 0, 1], () => wx, setWeather]] }); renderer.domElement.addEventListener('pointerdown', () => airs.open(false));
  for (const b of document.querySelectorAll('#tools button')) b.onclick = () => { b.blur(); ({ help, sound: hush, radio: wireless.toggle, fps: cycleFps, graphics, full: whole, report: () => report?.open(), air: () => airs.open() })[b.dataset.do](); };
  const fingers = touch({ canvas: renderer.domElement, walker, mode: () => mode, touring: () => !!tour?.on, wake: () => audio.wake(), changed: () => setMode(mode), blue: () => !!me.ride.blue, door: () => mode === 'drive' ? Math.abs(me.v) < 1.2 : mode === 'walk' && !nave.inside && !nave.ledge && (!!inReach() || Math.hypot(walker.p.x - me.x, walker.p.y - me.y) < model.t.L / 2 + 2) });
  // Workers can fetch the next stop while a clip plays. Finish expensive landmark
  // and interior builds between clips on Low. Leaving the tour drains the same queue.
  const builds = [], buildLater = f => lean.on && ready ? builds.push(f) : arrive(f);
  const showing = () => lean.on && tour.on && !tour.black;
  const nave = insides({ small: small(), crowd: () => tour?.on && tour.ledge, renderer, scene, post, walker, audio: () => audio, S, arrive: buildLater, note, folk: () => alive.cast, sky: () => ({ time: tour?.on && tour.sky ? tour.sky[0] : time, look: shownLook, dir }) }, [cathedral, museumInside, ...HALLS], [...LEDGES, SALLING, DOKK, KULBRO, FILMSTAIRS, BATH, HIP]);
  const setMode = m => { if (m !== mode) nave.cancel(); const p = walker.p, was = mode; if (m !== 'walk' && (nave.inside || nave.ledge)) { nave.out(); walker.aim(camera, tmpV); } if (m !== was) fingers.free(); if (m !== was) { note('you', { drive: 'Driving', walk: 'Walking', fly: 'Flying' }[m]); if (was === 'drive') { Object.assign(me, { v: 0, side: 0, acc: 0, yaw: 0, gas: 0, steer: 0 }); paintMat.userData.u.brake.value = 0; } if (m === 'walk') was === 'drive' ? walker.stand(...(([u, w]) => [me.x + Math.cos(me.h) * u - Math.sin(me.h) * w, me.y + Math.sin(me.h) * u + Math.cos(me.h) * w])(model.t.bus ? [4.9, -2.2] : [model.t.van ? 1 : 0, me.ride.wide + .87]), me.h, me.up) : walker.stand(p.x, p.y); if (m === 'fly') { const d = camera.getWorldDirection(new THREE.Vector3()); walker.hover(camera.position.x, -camera.position.z, camera.position.y, Math.atan2(-d.z, d.x), Math.asin(d.y), 14); } if (m === 'drive') { if (was === 'fly' || Math.hypot(p.x - me.x, p.y - me.y) > 14) go(p.x, p.y, p.h); snap = true; walker.free(); } mode = m; } fingers.sync(); $('#how').innerHTML = [...(fingers.on ? TOUCH_HELP : HELP)[m], ...m === 'drive' && me.ride.blue ? [[fingers.on ? 'Lamp' : 'Q', 'siren and blue lights']] : []].map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join(''); $('#speed small').textContent = m === 'fly' ? 'm above ground' : 'km/h'; for (const b of document.querySelectorAll('#modes [data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === m && !tour?.on); for (const b of document.querySelectorAll('#modes [data-tour]')) b.setAttribute('aria-pressed', !!tour?.on); if (list?.open) list.tell(); };
  // ---------- the Tour ----------
  let before = null; const TOUR = {
    begin() { note('you', 'Tour started'); walker.free(); if (list.open) list.toggle(false); before = { mode, x: walker.p.x, y: walker.p.y, z: walker.p.z, h: walker.p.h, tilt: walker.p.tilt, up: walker.p.up, air: walker.p.air }; ease = null; setMode('fly'); keys.clear(); },
    // handed over: one goes on flying from there and the sky drifts back to one's own. Otherwise everything is as it was
    end(stay) { post.first.reset(); note('you', 'Tour ended'); if (stay) { walker.hover(stay.x, stay.y, stay.z, stay.h, stay.tilt); ease = { from: shownLook, k: 0 }; setMode('fly'); return; } const b = before; if (b.mode === 'drive') { mode = 'drive'; setMode('drive'); snap = true; } else { const { mode: m, ...at } = b; mode = m; setMode(m); Object.assign(walker.p, at, { v: 0, vx: 0, vy: 0, vz: 0 }); } showLook(lookOf(time, wx)); } };
  // It lends the car, the walker or the camera to each clip and gives them back
  let lent = null; tour = reel({ p: walker.p, me, S, begin() { lent = { x: me.x, y: me.y, z: me.z, h: me.h, up: me.up, view, own: { type: me.ride.type, colour: paintMat.color.clone(), sign: paintMat.userData.u.says.value, call: me.blue, harm: handOver(harm, { t: model.t, row: 0, dents: [] }) } }; TOUR.begin(); }, end(stay, how) { const { view: v, own, ...at } = lent; if (stay && how === 'drive') { const d = camera.getWorldDirection(new THREE.Vector3()); stay = { x: camera.position.x, y: -camera.position.z, z: camera.position.y, h: Math.atan2(-d.z, d.x), tilt: Math.asin(d.y) }; } Object.assign(me, at, { v: 0, side: 0, w: 0, steer: 0, acc: 0, yaw: 0, gas: 0, over: null, fresh: true }); mend(harm); wear(own); view = v; if (mode === 'drive') mode = 'fly'; TOUR.end(stay); snap = true; },
    env: { card: ending, painted: () => !lean.on || (post.prepared() && post.first.ready()), mode(m, v, ride) { post.first.reset(); mode = m; view = v; snap = true; if (m === 'drive') { mend(harm); wear(ride || { type: 'hatch', colour: '#8f1214' }); me.shaken = 0; } post.forget(); }, cut() { snap = true; post.forget(); }, cars: l => alive.stage(l, drop), rail: letbane.lead, lights: a => alive.agents.lights.set(...a), others: () => alive.agents.cars.filter(a => a.p && Math.hypot(a.x - me.x, a.y - me.y) < 16), hit: () => harm.row > 0, sky: a => showLook(lookOf(...a)), floor: (x, y) => world.height(x, y, true), tread: dt => walker.tread(dt), build: id => nave.build(id), enter(id, spot, c) { nave.enter(id, spot); if (c.tone) nave.all.find(q => q.house.id === id).house.tone(c.tone); }, leave() { nave.out(false); },
      ready: (x, y, room) => outer.ready(x, y, 60) && !town1.lacks(x, y, Math.min(220, SPAN.homes * .6)) && !maps.lacks(x, y, 90) && !store.lacks(camera.position, 150) && sites.ready(x, y) && (!room || nave.state(room) === 'ready'),
      stir() { const q = who(); for (let i = 0; i < 3; i++) { alive.tick(.05, q, camera); maps.tick(q.x, q.y, .02); } },
      // the way is free when a clip begins: traffic in the car's lane, and people where one drives, walks or flies low
      clear(o, c) { const near = (a, r, low) => { for (let k = 0; k < o.n; k += 12) if ((!low || o.z[k] < 3.2) && Math.hypot(a.x - o.x[k], a.y - o.y[k]) < r) return true; return false; }, A = alive.agents; if (c.how === 'drive') for (const l of [A.cars, A.bikes]) for (const a of l) if (a.p && !a.staged && near(a, Math.max((large(a.type) ? 9 : 5) + (c.wide || 0), c.empty || 0))) a.p = null; for (const a of A.walkers) if (a.p && (near(a, c.wide || 2.2, c.how === 'fly') || c.film && Math.hypot(a.x - c.film[0], a.y - c.film[1]) < 18)) a.p = null; } } });
  const play = () => { freeze(false); tour.on ? tour.free(false) : tour.start(); };
  const easeBack = dt => { if (!ease) return; ease.k = Math.min(1, ease.k + dt / 4); const to = lookOf(time, wx); if (ease.k >= 1) { ease = null; showLook(to); } else showLook(mixLook(ease.from, to, ease.k), false); };
  // To a place whose part of town may not be here yet: it is fetched first, and one stays where one is until then
  let bound = null;
  const note2 = $('#bound');
  function travel(x, y, arrive, guideTarget) {
    bound = { x, y, arrive, guideTarget, start: performance.now() };
    under2();
    if (bound) {
      note2.textContent = 'Fetching this part of the town';
      note2.hidden = false;
    }
  }
  function under2() {
    if (!bound) return;
    const { x, y, arrive, guideTarget, start } = bound, now = performance.now();
    // A guide shot can look across a tile boundary. Load the camera's
    // surroundings too, and give the detailed landmark a head start.
    if (!outer || outer.ready(x, y, guideTarget ? 215 : 70)) {
      if (guideTarget) {
        const model = guideTarget.model?.startsWith('marks/') ? guideTarget.model : null;
        bound.until ??= now + (model ? 6000 : 1500);
        if (now < bound.until && (!sites.ready(x, y, model) || town1.lacks(x, y, 65))) return;
      }
      bound = null;
      note2.hidden = true;
      arrive();
    } else if (outer.lost(x, y) || now - start > 40000) {
      bound = null;
      note2.textContent = 'That part of the town could not be fetched. Check the connection and try again.';
      setTimeout(() => { if (!bound) note2.hidden = true; }, 6000);
    }
  }
  // a spot near a place with room in front of it, so one does not arrive with the nose against a wall
  const outlook = p => { walker.p.up = true; /* on a bridge, not below it */ let best = [-1, p.x, p.y, p.h]; for (let r = 0; r <= 34; r += 2) for (let k = 0, n = Math.max(1, Math.round(r * 1.6)); k < n; k++) { const x = p.x + Math.cos(k / n * 6.2832) * r, y = p.y + Math.sin(k / n * 6.2832) * r; if (world.dist(x, y, true) < 1.6 || !walker.room(x, y)) continue; const h = Math.atan2(p.ty - y, p.tx - x), far = Math.hypot(p.tx - x, p.ty - y); let t = .8; while (t < 45) { const d = world.dist(x + Math.cos(h) * t, y + Math.sin(h) * t, true); if (d < .3) break; t += Math.max(.4, d * .9); } const w = Math.min(t, 30) + 6 * Math.min(1, world.dist(x, y, true) / 4) - r * .6 - (far < 12 ? 20 : 0); if (w > best[0]) best = [w, x, y, h]; } return best.slice(1); };
  const visit = p => travel(p.x, p.y, () => visitNow(p)), visitNow = p => { nave.cancel(); note('you', 'Went to ' + p.name); if (tour.on) tour.free(true); if (p.inside) { if (mode !== 'walk') setMode('walk'); if (nave.busy()) return; const w = nave.where, l = nave.ledge; if (!nave.go(...p.inside) && !w && !l) walker.stand(...outlook(p), true); return; } if (mode === 'drive') go(p.x, p.y, p.h, p.street); else if (mode === 'walk') walker.stand(...outlook(p), true); else { const r = 70 + p.H * 1.1, g = p.low ? world.height(p.tx, p.ty) : 0 /* found by its name: its height is above the ground there, the places' above the sea */, z = g + 28 + p.H * .55; let x = p.tx - Math.cos(p.h) * r, y = p.ty - Math.sin(p.h) * r, up = z; while (solid(x, y, up)) up += 6; walker.hover(x, y, up, p.h, Math.atan2(g + p.H * .4 - up, r)); } };
  // where a click on the map puts one: the nearest point on a street with room for a car, or on any street or path for those without one. [x, y, heading, up, name]
  const lanes = {}, goal = (x, y) => { const car = mode === 'drive', all = lanes[car] ||= city.roads.concat(abroad).filter(r => r.k !== 'platform' && (!car || !/footway|path|cycleway/.test(r.k) && r.w >= 3)).flatMap(r => r.g.slice(1).flatMap((b, i) => { const a = r.g[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * (k + .5) / n, a[1] + (b[1] - a[1]) * (k + .5) / n, Math.atan2(b[1] - a[1], b[0] - a[0]), r.u, r.n]); }));
    const d = p => (p[0] - x) ** 2 + (p[1] - y) ** 2, ok = p => mode === 'fly' || (p.ok ??= car ? clear(p[0], p[1], p[3]) : world.dist(p[0], p[1], p[3]) > .6); return all.filter(p => d(p) < 6400).sort((p, q) => d(p) - d(q)).find(ok) || outer?.street(x, y) || undefined; };
  const arriveAt = t => travel(t[0], t[1], () => arriveNow(t)), arriveNow = t => { nave.cancel(); note('you', 'Went to ' + (t[4] || 'a street')); const [x, y, h, up] = t; if (tour.on) tour.free(true); if (mode === 'drive') clear(x, y, up) ? park(t) : go(x, y, h); else if (mode === 'walk') walker.stand(x, y, h, !!up); else { let z = world.height(x, y) + 24; while (solid(x, y, z)) z += 6; walker.hover(x, y, z, h, -.2); } };
  await stage('Drawing the street map', .85, 3, 3);
  list = atlas({ loadGuide, lucky: () => lucky(), city, deck, library: library.outline, places: PLACES, canvas: $('#map'), who, mode: () => mode, goal, go: arriveAt, visit, room: () => nave.where || nave.ledge }); for (const b of document.querySelectorAll('#modes button:not([data-guide])')) b.onclick = () => { if (b.dataset.tour !== undefined) { play(); b.blur(); return; } if (tour.on) tour.free(true); b.dataset.mode === 'drive' && mode === 'walk' ? getIn() : b.dataset.mode ? setMode(b.dataset.mode) : places(); b.blur(); }; const places = () => { walker.free(); if (!list.open) { gfx?.toggle(false); keys.clear(); } list.toggle(); if (list.open) note('you', 'Map opened'); }; $('#map').onclick = places; setMode('drive');
  // The catalogue, layout and styles travel together, only at the first request.
  const guideButton = $('[data-guide]');
  let guide, loadingGuide, guideArrival;
  async function loadGuide() {
    if (guide) return guide;
    if (!loadingGuide) {
      guideButton.setAttribute('aria-busy', 'true');
      loadingGuide = import('./guide.js').then(({ cityGuide }) => {
        guide = cityGuide({ camera, solid, rise, nave, button: guideButton, canvas: renderer.domElement,
          free() { walker.free(); fingers.free(); keys.clear(); },
          settings: S, tiles: () => [{ buildings: city.buildings, trees: city.props.trees }, ...outer.here],
          enter(p, spot) {
            list.toggle(false);
            const home = PLACES.find(q => q.inside?.[0] === p.room && !q.inside[1]);
            visit({ ...home, name: p.name, inside: [p.room, spot] });
          },
          fly(p, frame, onArrival) {
            list.toggle(false);
            // Leave a room first. The outdoor tile loader sleeps while indoors.
            nave.cancel();
            if (nave.inside) setMode('fly');
            travel(p.x, p.y, () => {
              if (tour.on) tour.free(true);
              setMode('fly');
              const { x, y, z, h, tilt } = frame();
              walker.hover(x, y, z, h, tilt);
              guideArrival = onArrival;
              hudT = 0;
              post.forget();
              hillT = 0;
              note('you', 'Flew to ' + p.name);
            }, p);
          } });
        return guide;
      }).catch(e => {
        console.warn('City guide', e);
        guideButton.title = 'Could not load city guide. Retry (I)';
      }).finally(() => { loadingGuide = null; guideButton.removeAttribute('aria-busy'); });
    }
    return loadingGuide;
  }
  const toggleGuide = async () => {
    guideButton.blur();
    if (list.open || tour.on || loadingGuide) return;
    const ready = await loadGuide();
    if (!list.open && !tour.on) ready?.toggle();
  };
  guideButton.onclick = toggleGuide;
  async function lucky() {
    if (tour.on || loadingGuide || bound) return;
    help(false);
    const ready = await loadGuide();
    if (!ready || tour.on || ready.reading) return;
    if (list.open) list.toggle(false); // from the map too: it closes, and one flies there
    ready.lucky();
  }
  // K stops the world but not the one who looks: one can turn round, walk or fly among those who stand still. They get a step of almost nothing (MOMENT, never 0: some divide by it),
  // and stay round the place where it was stopped (held.at), so that nobody is taken away or put down while one looks around
  const MOMENT = 1e-6; let held = null, lost = 0; /* ms the town has stood still */
  const freeze = (on = !held) => { if (on === !!held) return; if (on) { const p = who(); held = { at: { ...p }, x: p.x, y: p.y, car: { x: me.x, y: me.y, v: me.v, side: me.side, w: me.w, yaw: me.yaw, acc: me.acc } }; Object.assign(me, { v: 0, side: 0, w: 0, yaw: 0, acc: 0 }); }
    else { const { x, y, ...way } = held.car; held = null; if (mode === 'drive' && me.x === x && me.y === y) Object.assign(me, way); /* it goes on at the speed it had */ }
    $('#held').hidden = !on; note('you', on ? 'Paused' : 'Went on'); }; $('#held').onclick = e => { e.currentTarget.blur(); freeze(false); };
  const keys = new Set(); addEventListener('keydown', e => { if (e.repeat || gfx?.busy) return; const c = e.code;
    if (guide?.reading) return;
    if (c === 'KeyK' && !e.metaKey && !e.ctrlKey && !e.altKey) { freeze(); return; }
    if (tour.on && /^(Space|Escape|Key[OXWASDQETVPRC]|Arrow.*|Digit.)$/.test(c)) freeze(false);
    if (c === 'KeyL' && !e.metaKey && !e.ctrlKey && !e.altKey) { lucky(); return; }
    if (c === 'KeyI' && !e.metaKey && !e.ctrlKey && !e.altKey) { toggleGuide(); return; }
    if (c === 'KeyO' && !e.metaKey && !e.ctrlKey && !e.altKey) { play(); return; }
    if (tour.on && !e.metaKey && !e.ctrlKey && !e.altKey) { if (c === 'Space') { tour.pause(); e.preventDefault(); return; } if (c === 'ArrowLeft' || c === 'ArrowRight') { tour.jump(c === 'ArrowRight' ? 1 : -1); e.preventDefault(); return; } if (c === 'Escape') { tour.free(false); return; } if (c === 'KeyX' || /^Key[WASDQ]$|Arrow/.test(c)) { tour.free(true); if (c === 'KeyX') return; } else if (/^Key[ETVPRC]$|^Digit/.test(c)) tour.free(true); }
    keys.add(c); if (c === 'KeyC' && mode === 'drive') { view = (view + 1) % 4; snap = true; } if (c === 'KeyT') setTime((time + 1) % 4); if (c === 'KeyV') setWeather((wx + 1) % 4); if (c === 'KeyR') { nave.cancel(); if (mode === 'drive') go(me.x, me.y, me.h); else { const [, , x, y] = nearest(walker.p.x, walker.p.y); mode === 'walk' ? walker.stand(x, y) : setMode('walk'); } } if (e.metaKey || e.ctrlKey || e.altKey) return; if (c === 'KeyE') mode === 'walk' ? getIn() : setMode('walk'); if (c === 'KeyQ' && mode === 'drive' && me.ride.blue) me.blue = !me.blue; if (c === 'KeyX') setMode(mode === 'fly' ? 'drive' : 'fly'); if (c === 'KeyP') places(); if (c === 'KeyG') graphics(); if (c === 'KeyM') { hush(); } if (c === 'KeyN' && !tour?.on) wireless.toggle(); if (c === 'KeyJ' && !tour?.on) wireless.next(); if (c === 'KeyF') cycleFps(); if (c === 'KeyB') { e.preventDefault(); report?.open(); } if (c === 'KeyH') help(); if (c === 'Escape') { help(false); airs.open(false); } if (/Digit[1-9]/.test(c)) visit(PLACES[c[5] - 1]); if (/Space|Arrow/.test(c)) e.preventDefault(); }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const on = (...k) => { if (tour.on) return tour.press?.(k) || 0; let v = 0; for (const c of k) v = keys.has(c) ? 1 : Math.max(v, fingers.pad[c] || 0); return v; };
  // something firm pushes the car away at (px, py): it is thrown round by a blow beside its middle (crash.js). shaken: after a hard one the tyres have lost their hold for a moment
  const jolt = lost => { if (lost > 1.2) { me.shaken = Math.min(1, Math.max(me.shaken || 0, lost / 9)); me.thump = Math.max(me.thump, Math.min(1, lost * .16)); me.nodV -= Math.min(1.2, lost * .12) * Math.sign(me.v || 1); } };
  function push(px, py, nx, ny, depth, ox = 0, oy = 0 /* how fast it moves itself */) { me.x += nx * depth; me.y += ny * depth; const lost = struck(me, px, py, nx, ny, { ox, oy }); jolt(lost); return lost; }
  // a post, a tree or a shelter: it bends as long as the car leans on it, and breaks when it has taken what it can (crash.js, posts.js)
  function yieldTo(p, b, dt) { const q = b.post ||= { get bx() { return p.bx; }, set bx(v) { p.bx = v; }, get by() { return p.by; }, set by(v) { p.by = v; }, get used() { return p.used; }, set used(v) { p.used = v; }, set touched(v) { p.touched = v; }, x: b[0], y: b[1], r: b[2], kind: p.kind }, r = against(me, q, dt); if (!r) return; p.near = true;
    p.lost = (performance.now() - (p.since || 0) > 400 ? 0 : p.lost) + r.hit; p.since = performance.now(); jolt(Math.min(4, r.hit * 3)); me.shaken = Math.min(1, Math.max(me.shaken || 0, p.lost / 12)); audio.impact(p.kind.wood ? 'wood' : 'post', Math.max(r.hit * 4, p.lost), b[0], b[1], p);
    if (p.kind.shape === 'hut') smash(b[0], b[1], r.broke ? Math.max(6, p.lost) : Math.max(p.lost, r.hit * 4), p, r.broke); if (r.broke) { const c = Math.cos(me.h), s = Math.sin(me.h); bent.snap(p, c * me.v - s * me.side, s * me.v + c * me.side); } else bent.press(p, r.hit); if (r.hit > .01) dent(b[0] + p.bx, b[1] + p.by, r.hit * 1.8 /* all of it on one narrow place */, { r: .36 + b[2], y: .55 }); }
  const apart = (x, y, up) => !!up !== !!me.up && (both(x, y) || both(me.x, me.y)); // one of us is on the bridge, the other below it
  function drive(dt) {
    me.up = level(me.x, me.y, me.up);
    const gas = on('KeyW', 'ArrowUp'), brake = on('KeyS', 'ArrowDown'), hand = on('Space'), want = on('KeyA', 'ArrowLeft') - on('KeyD', 'ArrowRight'), sp = Math.abs(me.v); let acc = 0;
    const wet = me.covered ? 0 : W.wWet.value, paved = floor(me.x, me.y), mu = hold(paved, wet) * me.ride.grab * (1 - .5 * (me.shaken = Math.max(0, (me.shaken || 0) - dt * 1.1))), moving = Math.hypot(me.v, me.side), slow = brake && me.v > .5 || gas && me.v < -.5 || brake && moving > 2.5 && me.v > -.5;
    if (me.over) { // on its side, its roof or on the way there: it slides along until it lies still, waits a little and is put back on its wheels
      const o = me.over, k = Math.max(0, 1 - 4.4 * dt / Math.max(.01, moving)); me.v *= k; me.side *= k; me.w = (me.w || 0) * Math.exp(-dt * 1.2); me.h += me.w * dt; me.steer *= Math.exp(-dt * 5); me.pedal = 0;
      if (o.up !== undefined) { o.up += dt / 1.3; const e = Math.min(1, o.up), q = e * e * (3 - 2 * e); o.a = o.from * (1 - q); o.high = me.ride.cg + Math.abs(Math.sin(o.a)) * .4; if (e === 1) me.over = null; }
      else { const was = o.on; o.high = tumble(o, dt, me.ride); if (o.on !== was && was !== undefined && Math.abs(o.va) > .5) me.thump = Math.max(me.thump, Math.min(1, Math.abs(o.va) * .35)); if (o.still > .3 && Math.abs(Math.sin(o.a)) < .03 && Math.cos(o.a) > 0) me.over = null; else if (o.on !== was && was !== undefined && Math.abs(o.va) > .5) { const l = Math.sin(o.a) > 0 ? 1 : -1, top = Math.cos(o.a) < -.2; dent(me.x - Math.sin(me.h) * l * me.ride.wide + Math.cos(me.h) * .1, me.y + Math.cos(me.h) * l * me.ride.wide + Math.sin(me.h) * .1, 2.5 + Math.abs(o.va) * 1.6, { r: .8, top, y: .8 }); } else if (o.still > 2.2 && moving < .5) { o.up = 0; o.from = Math.atan2(Math.sin(o.a), Math.cos(o.a)); } }
    } else {
      me.steer += (steering(me, want, mu) - me.steer) * (1 - Math.exp(-dt * (want ? 9 : 11) * me.ride.quick));
      // the pedal takes a moment to go down: a short press slows the car, a long hard one locks the wheels
      const foot = slow ? Math.max(+brake, me.v < 0 ? +gas : 0) : 0; me.pedal = (me.pedal || 0) + (foot - (me.pedal || 0)) * Math.min(1, dt * (foot ? 10 : 12)); me.held = me.pedal > .85 ? (me.held || 0) + dt : 0;
      const back = !slow && !gas && brake ? reverse(me.v, me.ride) : null, pull = slow ? 0 : gas ? gas * thrust(me.v, me.ride) : back ? back.pull * brake : 0, now = grip(me, { pull, boost: back ? back.boost * brake : 0, brake: PEDAL * me.pedal, hand, keep: footing(me.held), mu, drag: sp * (.03 + sp * .0009) * me.ride.drag + (gas || brake ? .2 : 1.1) }, dt); acc = now.ax; me.locked = moving > 2 && (now.front || now.rear);
      // tyre marks
      if (moving > 2.5 && (me.locked || Math.abs(me.side) > 1.6)) { const c = Math.cos(me.h), s = Math.sin(me.h), black = paved < 4 ? Math.min(.42, .14 + moving * .02) * (1 - wet * .55) : 0; wheels.forEach(({ f, s: q }, i) => { const u = f > 0 ? axF : axB, l = -q * me.ride.track, x = me.x + c * u - s * l, y = me.y + s * u + c * l, slips = (f > 0 ? now.front : now.rear) || Math.abs(me.side + me.w * u - (f > 0 ? me.v * Math.tan(me.steer) : 0)) > 1.8; marks(i, x, y, world.height(x, y, me.up), slips ? black : 0); }); me.marked = true; } else if (me.marked) { for (let i = 0; i < 4; i++) marks(i, 0, 0, 0, 0); me.marked = false; }
      // sideways against a kerb: the wheels stop, the car wants on
      if (Math.abs(me.side) > 2.6 && !(me.tripped > 0)) { const c = Math.cos(me.h), s = Math.sin(me.h), q = Math.sign(me.side), at = (u, l) => world.height(me.x + c * u - s * l, me.y + s * u + c * l, me.up); for (const u of [axF, axB]) { const step = at(u, q * (me.ride.track + .3)) - at(u, q * (me.ride.track - .05)); if (step > .06 && step < .6) { me.over = { a: 0, va: trip(me.side, me.ride) }; me.w += (u > 0 ? -1 : 1) * me.side * .12; me.side *= .4; me.v *= .85; me.thump = 1; me.tripped = .5; break; } } } else me.tripped = (me.tripped || 0) - dt;
    }
    const bump = (bx, by, r, ox, oy, kind, target) => { const dx = bx - me.x, dy = by - me.y, c = Math.cos(me.h), s = Math.sin(me.h), u = dx * c + dy * s, w = dy * c - dx * s, { half, wide } = me.ride, qx = Math.max(-half, Math.min(half, u)), qy = Math.max(-wide, Math.min(wide, w)), ex = qx - u, ey = qy - w, l = Math.hypot(ex, ey); if (l < r) { const k = l || 1, nx = l ? ex / k : -1, ny = l ? ey / k : 0; const speed = push(bx, by, nx * c - ny * s, nx * s + ny * c, r - l, ox, oy); if (kind === 'car' && target?.harm) crumple(speed, target); else if (kind !== 'bike') dent(bx, by, speed, { r: Math.min(.7, .3 + r * .4) }); if (kind) audio.impact(kind, speed, bx, by, target); } };
    // forward in steps no longer than 25 cm, or 8 cm beside something that bends: at 120 km/h a picture is more than half a metre
    const about = [], far = me.ride.half + 1.45, R = me.ride.half > 3 ? 2 : 1; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const b of hits.get((Math.floor(me.x / 6) + i) + ',' + (Math.floor(me.y / 6) + j)) || []) if (!b[4]?.held /* it gives way: physics.js */ && (b[3] === undefined || !!b[3] === !!me.up) && Math.hypot(b[0] - me.x, b[1] - me.y) < far + b[2]) about.push(b);
    const way = Math.hypot(me.v, me.side) * dt, parts = Math.min(24, Math.max(1, Math.ceil(way / (about.some(b => b[5]) ? .08 : .25)))), dp = dt / parts;
    for (let n = 0; n < parts; n++) { const c = Math.cos(me.h), s = Math.sin(me.h); me.x += (c * me.v - s * me.side) * dp; me.y += (s * me.v + c * me.side) * dp;
      for (const [u, w] of me.ride.feelers) { const x = me.x + c * u - s * w, y = me.y + s * u + c * w, d = world.dist(x, y, me.up); if (d < .12) { const g = world.grad(x, y, me.up), lost = push(x, y, g[0], g[1], Math.min(.5, .12 - d)), v = Math.hypot(me.v, me.side); if (lost > 1) smash(x, y, lost); if (lost > .3 || v > 2) dent(x, y, lost, { r: .62, rub: v > 2 ? v * dp : 0 }); } }
      for (const b of about) { const p = b[5]; if (!p) bump(b[0], b[1], b[2], 0, 0, b[4]?.heavy ? 'car' : null, b[4]); else if (!p.broken) yieldTo(p, b, dp); } }
    const give = .3 + Math.min(1, Math.abs(me.v) * .045); /* the physics answers two pictures later */ for (const a of falling.solid()) if (a.p && Math.hypot(a.x - me.x, a.y - me.y) < me.ride.half + 8 && !apart(a.x, a.y, a.up)) for (const u of spread(a.type)) bump(a.x + Math.cos(a.h) * u, a.y + Math.sin(a.h) * u, (large(a.type) ? 1.3 : .95) - (a.soft ? give + Math.max(0, 2.15 - a.soft) : a.hit ? give + Math.max(0, (large(a.type) ? alive.types[a.type].t.L / 2 - .1 : 2.15) - a.hit.heavy.L / 2) : 0), Math.cos(a.h) * (a.v || 0), Math.sin(a.h) * (a.v || 0), 'car', a.target || a); /* those that can be shoved are stopped by the physics; this is only for one wedged against a wall */
    if (trains.train && !me.up) for (const c of trains.train.cars) { const b = trains.train.boxes[c]; if (Math.hypot(b.x - me.x, b.y - me.y) < 14) for (let u = -9; u <= 9; u += 2) bump(b.x + Math.cos(b.h) * u, b.y + Math.sin(b.h) * u, 1.6); }
    for (const t of letbane.trams) for (const p of t.pts) if (Math.abs(p[0] - me.x) < far + 1.6 && Math.abs(p[1] - me.y) < far + 1.6) bump(p[0], p[1], p[2]);
    for (const a of alive.agents.bikes) if (a.p && !a.hit && Math.hypot(a.x - me.x, a.y - me.y) < far + 1.6 && !apart(a.x, a.y, a.up)) bump(a.x, a.y, .5, 0, 0, 'bike', a);
    me.acc = Math.max(-11, Math.min(11, acc)); me.yaw = me.w || 0; me.gas = me.over ? 0 : gas || (brake && !slow ? .7 : 0);
    me.braking = !!(slow && !me.over);
    me.handbrake = hand;
    paintMat.userData.u.brake.value = me.braking || hand ? 1 : 0;
  }
  const paved0 = paving(city), [fx0, fy0, fx1, fy1] = city.frame, KINDS = { 3: 4 } /* grass */, floor = (x, y) => x > fx0 && y > fy0 && x < fx1 && y < fy1 ? paved0(x, y) : KINDS[world.kind(x, y)] || 0, audio = sound(S, { world, city, solid, floor, flock: alive.flock, rail: letbane, agents: alive.agents,
    train: trains.train, fleet: marina.fleet, southFleet: () => sites.all.find(m => m.id === 'marina')?.made?.fleet }); let muted = 0;
  function listen(dt) { const me = who(), inside = r => within([me.x, me.y], r); const surface = floor(me.x, me.y), under = !me.air && !me.up && onDeck(me.x, me.y) || city.under.some(u => Math.abs(u.r[0][0] - me.x) < 60 && inside(u.r)); me.covered = under; me.rough = (me.rough || 0) + (ROUGH[surface] - (me.rough || 0)) * Math.min(1, dt * 6); audio.tick(dt, me, camera, { dawn: shownLook.i === 3, wipe: post.screen.time.value, rain: W.wRain.value, wind: gustAt(me.x, -me.y), wet: W.wWet.value, night: night.value, surface, inside: view === 2 && mode === 'drive' }); }
  // the springs: every dent a wheel runs into pushes the body, which bobs, nods and rocks until it is still again. It also tugs a little at the steering
  Object.assign(me, { bob: 0, bobV: 0, nod: 0, nodV: 0, rock: 0, rockV: 0, dents: [0, 0, 0, 0], thump: 0, clank: 0 });
  function feel(dt, c, s) { const v = Math.abs(me.v), grain = mode === 'drive' ? (me.rough || 0) ** 2 * Math.min(1, v / 6) : 0, now = wheels.map(({ f, s: q }) => { const u = f > 0 ? axF : axB, X = me.x + c * u + s * q * me.ride.track, Y = me.y + s * u - c * q * me.ride.track, z = land.dent(X, Y) + (outer?.dent(X, Y) || 0), iron = land.hit.iron || outer?.iron(X, Y); if (iron && v > 1.5 && !me.on) me.clank = Math.min(1, v / 12); me.on = iron ? 4 : Math.max(0, (me.on || 0) - 1); return z + (Math.random() - .5) * .011 * grain; });
    const kick = now.map((z, i) => z - me.dents[i]), big = Math.max(...kick.map(Math.abs)); if (big > .007 && v > 1.5) me.thump = Math.max(me.thump, Math.min(1, big * 30 * Math.min(1, v / 9))); me.dents = now; const h = Math.min(1, v / 5), m = (now[0] + now[1] + now[2] + now[3]) / 4, n = (now[0] + now[1] - now[2] - now[3]) / 2 / (axF - axB), r = (now[1] + now[3] - now[0] - now[2]) / 2 / me.ride.track / 2;
    me.h += ((kick[0] - kick[1]) * .10 + (kick[2] - kick[3]) * .03) * h; me.bobV += (kick[0] + kick[1] + kick[2] + kick[3]) / 4 * 9 * h; me.nodV += (kick[0] + kick[1] - kick[2] - kick[3]) / 2 * 5 * h; me.rockV += (kick[1] + kick[3] - kick[0] - kick[2]) / 2 * 6 * h;
    let left = Math.min(dt, .06); while (left > 1e-5) { const t = Math.min(left, .008); left -= t; for (const [a, b, to, w, z] of [['bob', 'bobV', m, 11, .32], ['nod', 'nodV', n, 12, .34], ['rock', 'rockV', r, 13, .34]]) { me[b] += ((to - me[a]) * w * w - 2 * z * w * me[b]) * t; me[a] += me[b] * t; } } return now; }
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), aimAt = new THREE.Vector3(), tmp = new THREE.Vector3(), hand = operator(S);
  const ceiling = (x, y) => { for (const u of city.under) if (Math.abs(u.r[0][0] - x) < 70 && Math.abs(u.r[0][1] - y) < 70 && within([x, y], u.r)) return u.h; return 99; }; // of the passage at x, y
  // Looking round from the car: a drag with the mouse turns the camera about it (in the windscreen view the head), and it glides back when let go
  const glance = { held: null, yaw: 0, tilt: 0, toYaw: 0, toTilt: 0, at: [0, 0] }; { const cv = renderer.domElement, end = e => { if (e.pointerId !== glance.held) return; glance.held = null; cv.style.cursor = ''; };
    cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.button || mode !== 'drive' || tour.on) return; glance.held = e.pointerId; glance.at = [e.clientX, e.clientY]; cv.style.cursor = 'grabbing'; try { cv.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } });
    /* on the window: a browser may let go of the captured mouse while the button is still down */ addEventListener('pointermove', e => { if (e.pointerId !== glance.held) return; if (!(e.buttons & 1)) { end(e); return; } const seat = view === 2; glance.toYaw -= (e.clientX - glance.at[0]) * .0052; glance.toTilt = Math.max(seat ? -.5 : -1.15, Math.min(seat ? .6 : .25, glance.toTilt - (e.clientY - glance.at[1]) * .0042)); if (seat) glance.toYaw = Math.max(-1.9, Math.min(1.9, glance.toYaw)); glance.at = [e.clientX, e.clientY]; });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, end); addEventListener('blur', () => { if (glance.held !== null) end({ pointerId: glance.held }); }); }
  const glide = dt => { const g = glance; if (mode !== 'drive' || tour.on) { if (g.held !== null) { g.held = null; renderer.domElement.style.cursor = ''; } g.yaw = g.tilt = g.toYaw = g.toTilt = 0; return; } if (g.held === null && (g.toYaw || g.toTilt)) { const turns = Math.round(g.yaw / (2 * Math.PI)) * 2 * Math.PI; /* back the short way round */ g.yaw -= turns; g.toYaw = g.toTilt = 0; } const k = 1 - Math.exp(-dt * (g.held === null ? 5 : 22)); g.yaw += (g.toYaw - g.yaw) * k; g.tilt += (g.toTilt - g.tilt) * k; if (g.held === null && Math.abs(g.yaw) + Math.abs(g.tilt) < .001) g.yaw = g.tilt = 0; };
  function pose(dt) {
    glide(dt);
    const c = Math.cos(me.h), s = Math.sin(me.h), hs = wheels.map(({ f, s: q }) => world.height(me.x + c * (f > 0 ? axF : axB) - s * -q * me.ride.track, me.y + s * (f > 0 ? axF : axB) + c * -q * me.ride.track, me.up)), dents = me.up ? [0, 0, 0, 0] : feel(dt, c, s), mean = (hs[0] + hs[1] + hs[2] + hs[3]) / 4, k = 1 - Math.exp(-dt * 14); me.z += (mean - me.z) * k; me.pitch += (((hs[0] + hs[1] - hs[2] - hs[3]) / 2) / (axF - axB) - me.pitch) * k; me.roll += (((hs[1] + hs[3] - hs[0] - hs[2]) / 2) / me.ride.track / 2 - me.roll) * k;
    car.position.set(me.x, me.z + me.bob, -me.y); wheels.forEach((w, i) => w.g.position.y = model.r - me.bob * .7 + dents[i]); car.rotation.set(0, me.h, 0); blob.visible = !me.over; if (me.over) { const o = me.over, cg = me.ride.cg, high = o.high ?? cg, l = -cg * Math.sin(o.a); car.position.set(me.x - s * l, me.z + high - cg * Math.cos(o.a), -(me.y + c * l)); car.rotation.set(-o.a, me.h, 0, 'YXZ'); } me.lean = (me.lean || 0) + (Math.max(-1, Math.min(1, me.acc / 9)) * .022 - (me.lean || 0)) * (1 - Math.exp(-dt * 6)); me.tilt = (me.tilt || 0) + (Math.max(-1, Math.min(1, me.yaw * me.v / 9)) * .035 - (me.tilt || 0)) * (1 - Math.exp(-dt * 6)); shell.rotation.set(me.tilt + me.roll * .6 + me.rock, 0, me.pitch + me.lean + me.nod); me.spin -= me.v * dt / model.r; for (const w of wheels) { w.g.rotation.y = w.f > 0 ? me.steer : 0; w.w.rotation.z = w.s > 0 ? me.spin : -me.spin; }
    beam.power = mode === 'drive' ? 1500 * night.value : 0; if (night.value) beam.aim(me, me.ride.half, harm.lamps);
    if (mode !== 'drive') { const p = walker.p; walker.aim(camera, look); if (tour.on) tour.hold(camera, W.wTime.value); if (mode === 'walk') hand.hold(dt, camera, p, 0); if (camera.fov !== S.fov) { camera.fov = S.fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); shade(p, mode === 'fly' ? Math.max(0, p.z - world.height(p.x, p.y)) : 0); return; }
    hand.follow(dt, me, snap); const swing = hand.swing, lens = hand.lens(me.v), R = me.ride, back = (R.back[view] || 0) * Math.max(1, Math.min(1.6, .95 / camera.aspect)) /* further away on an upright phone */, hi = [...R.over, R.seat[1], 30][view];
    if (view < 2) { const way = swing + glance.yaw, C = Math.cos(way), S = Math.sin(way), low = Math.cos(glance.tilt); let r = (back + Math.abs(me.v) * .035 + 1) * lens.dolly - 1; for (let t = 1.2; t < r; t += .3) if (world.dist(me.x - C * t, me.y - S * t, me.up) < .35 && cells.kind(Math.floor((me.x - C * t - X0) / CELL), Math.floor((me.y - S * t - Y0) / CELL)) !== 2) { r = Math.max(2.4, R.half + .45, t - .3); break; } me.r = snap ? r : (me.r || r) + (r - (me.r || r)) * (1 - Math.exp(-dt * (r < me.r - .8 ? glance.yaw ? 30 : 12 : 7))); eye.set(me.x - C * me.r * low, me.z + hi - Math.sin(glance.tilt) * me.r, -(me.y - S * me.r * low)); if (glance.tilt || glance.yaw) eye.y = Math.max(eye.y, world.height(eye.x, -eye.z, me.up) + .5); const A = way + hand.lead * .3, on = 4 - 3.4 * Math.min(1, Math.abs(glance.yaw) * .6 + Math.abs(glance.tilt)); /* the car itself comes to the middle */ look.set(me.x + Math.cos(A) * on, me.z + R.aim + (view ? .2 : .25), -(me.y + Math.sin(A) * on)); }
    else if (view === 2) { const out = R.seat[0] + .6 * Math.min(1, Math.abs(glance.yaw)) /* or one's own windscreen stands in the way */; eye.set(me.x + c * out, me.z + hi + me.bob + .12 * Math.min(1, Math.abs(glance.yaw)), -(me.y + s * out)); const A = me.h + hand.lead * .22 + glance.yaw; look.set(me.x + Math.cos(A) * 12, me.z + hi - .08 + me.bob + me.nod * 9 + Math.tan(glance.tilt) * 12, -(me.y + Math.sin(A) * 12)); } else { const c = Math.cos(me.h + glance.yaw), s = Math.sin(me.h + glance.yaw); eye.set(me.x - c * 34, me.z + hi, -(me.y - s * 34)); look.set(me.x + c * 14, me.z + 2, -(me.y + s * 14)); }
    // stay below the bridge: the one over Åboulevarden and those at the station have one height, each of the outer town its own
    if (!me.up && view < 3) for (const [x, y] of [[eye.x, -eye.z], [me.x, me.y]]) if (over(x, y) >= LOW) eye.y = Math.min(eye.y, Math.max(me.z + .9, rise(x, y) + over(x, y) - 1.2)); else if (onDeck(x, y)) eye.y = Math.min(eye.y, DECK - BEAM - .3);
    if (!me.up && view < 3) { const h = Math.min(ceiling(me.x, me.y), ceiling(eye.x, -eye.z), ceiling((me.x + eye.x) / 2, (me.y - eye.z) / 2)); if (h < 9) eye.y = Math.min(eye.y, me.z + h - .4); }
    const film = tour.on && tour.film; if (film) { const [x, y, z] = film.eye, [u, v, w] = film.see; eye.set(x, z, -y); look.set(u, w, -v); }
    camera.position.copy(eye); aimAt.lerp(look, snap ? 1 : 1 - Math.exp(-dt * 16)); camera.lookAt(aimAt); if (view < 3) hand.hold(dt, camera, me, me.rough || 0); if (view === 2 && me.over) camera.rotateZ(me.over.a); const fov = view < 3 ? lens.fov : S.fov; if (Math.abs(fov - camera.fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); snap = false;
    shade(glance.yaw ? { x: me.x, y: me.y, h: me.h + glance.yaw } : me, 0);
  }
  // the part of the city that throws sharp shadows lies ahead of the eye; it grows in three sizes with the height
  let reach = 85; function shade(p, up) {
    if (lean.on) { const limit = Math.min(2600, 450 + 25 * Math.max(0, Math.round(up) - 12)); if (limit !== horizon) { horizon = limit; applyFog(); } }
    const q = up > 100 ? 340 : up > 30 ? 170 : 85, D = 200 + (q - 85) * 1.3, sc = sun.shadow.camera; if (q !== reach) { reach = q; Object.assign(sc, { left: -q, right: q, top: q, bottom: -q, far: 2 * D + 20 }); sc.updateProjectionMatrix(); sun.shadow.normalBias = .06 * q / 85; }
    const tx = 2 * q / S.shadowSize * 8, on = q / 2 + Math.min(120, up * .5), fx = Math.round((p.x + Math.cos(p.h) * on) / tx) * tx, fy = Math.round(-(p.y + Math.sin(p.h) * on) / tx) * tx; const fh = Math.round(lift(fx, -fy)); sun.target.position.set(fx, fh, fy); sun.position.set(fx, fh, fy).addScaledVector(dir, D); }
  // lamps nearest the car or the walker give real light at night
  // Six real lights (one on Low) stand in for the nearest lamps. A light never jumps while it shines: it fades out, moves, and fades in again
  const RANGE = 48, at = spots.map(() => null), glowing = spots.map(() => 0); let lampT = 0, lampsHere = []; function lamps(dt) {
    if (!night.value) { spots.forEach((s, i) => { s.intensity = glowing[i] = 0; at[i] = null; }); return; } const me = who(), fwd = Math.min(24, 10 + Math.abs(me.v || 0) * .6), fx = me.x + Math.cos(me.h) * fwd, fy = me.y + Math.sin(me.h) * fwd, away = p => Math.hypot(p[0] - fx, p[1] - fy);
    if ((lampT -= dt) <= 0) { lampT = .25; lampsHere = []; for (const p of things.lights) { const d = away(p); if (d < RANGE) lampsHere.push([d, p]); } lampsHere.sort((a, b) => a[0] - b[0]); lampsHere.length = Math.min(lampsHere.length, spots.length); lampsHere = lampsHere.map(l => l[1]); }
    spots.forEach((s, i) => { let p = at[i]; if (p && glowing[i] < .02 && !lampsHere.includes(p)) p = at[i] = null; if (!p) { p = at[i] = lampsHere.find(q => !at.includes(q)) || null; if (p) { s.position.set(p[0], p[2], -p[1]); s.color.set(p[4] ?? 0xffc98f); } glowing[i] = 0; } if (!p) { s.intensity = 0; return; }
      const to = lampsHere.includes(p) ? Math.max(0, Math.min(1, (RANGE - away(p)) / 16)) : 0; glowing[i] += (to - glowing[i]) * (1 - Math.exp(-dt * (to ? 2.6 : 5))); s.intensity = 18 * glowing[i] * night.value * (p[3] ?? 1); }); }

  // ---------- map and street name ----------
  let hudT = 0; function hud(dt) { const me = who(); $('#speed b').textContent = Math.round(mode === 'fly' ? me.z - walker.span()[0] : Math.abs(me.v) * 3.6); heard(); if ((hudT -= dt) > 0) return; hudT = .08; if (fingers.on) fingers.sync(); /* no small map there */ else list.corner(me); offer(inReach()); const n = nearest(me.x, me.y); $('#street').textContent = nave.sign() || (n[0] < (mode === 'fly' ? 40 : 16) ? n[1].n : ''); }

  // everybody who has arrived by now, and later the others: made ready first, so nothing stops for them
  // when all eight are here, the people behind the windows are drawn from them (windowfolk.js), for every picture
  // then the large textures are packed on the graphics card, one a picture (squeeze.js).
  let packing = false, more = false; const pack = () => { if (!lean.packed || !squeeze.can) return; if (packing) { more = true; return; } const list = loose(renderer, scene, [rooms.uGoods.value]), tried = list.length; let work = null; const next = () => { if (work && !work.next().done) return requestAnimationFrame(next); const e = list.pop(); if (!e) { packing = false; note('card', tried + ' textures packed'); if (more) { more = false; pack(); } return; } work = squeeze(...e, lean.on ? 500000 : undefined); requestAnimationFrame(next); }; if (list.length) { packing = true; next(); } };
  let crowded = null, dressed = true; const behind = () => { if (!ready || !alive.cast.every(c => c.cap)) return; dressed = true; if (!S.rooms || crowded) pack(); else return windowFolk(renderer, alive.cast).then(f => { crowded = f; pack(); }); };
  join = p => { const q = person(p); for (const o of [q.mesh, q.far]) light(o); if (!ready) return alive.join(q); post.warm(q.mesh, scene, camera).then(() => arrive(() => { alive.join(q); behind(); })); }; crowd.forEach(join); crowd.length = 0;
  renderer.domElement.addEventListener('webglcontextrestored', () => { rooms.uFolk.value = alive.cast.modern ? -1 : 0; dressed = false; const p = who(); redraw(); store.again(camera.position); maps.fill(p.x, p.y); mirrors(shownLook, 0); again(CAST, { surfaces: tex.fill, goods: setGoods, cars: all => repaint(garage, all), people: p => alive.cast.find(c => c.name === p.name)?.refill?.(p), done: behind }); });
  // Two sets of people: those of people-lab, and the eight bodies of people.js. The eight are drawn only for whoever chose them (or if the others cannot be made at all). While
  // somebody new is on the way nobody stands there, and then they fade in. `modern` says which of the two counts; the eight stay in any case, since routes and poses go by them.
  let coming2 = null, broken = false;
  const failedPeople = error => { broken = true; hands = null; alive.cast.population?.dispose(); alive.cast.population = null; alive.cast.modern = false; note('load', 'The new people could not be made, so the old ones are shown.'); console.warn('People', error); };
  function updatePeople() {
    const cast = alive.cast;
    if (S.characters !== 1) { broken = false; if (cast.population || cast.modern) { cast.population?.dispose(); cast.population = null; cast.modern = false; hands?.then(h => h.worker.terminate(), () => {}); hands = null; } return; }
    if (broken || coming2 || cast.population || !cast.every(c => c.cap)) return;
    // Chosen while playing: the old ones stay until the first of the new are ready
    const mine = hands ??= sew(lean.on ? 12 : CROWD);
    return coming2 = mine.then(async h => { if (ready) await h.filled; if (hands !== mine) return; const made = h.population(cast, light, failedPeople, h); if (broken) made.dispose(); else { cast.population = made; cast.modern = true; } hands = null; }).catch(failedPeople).finally(() => { coming2 = null; });
  }
  const lampsOf = () => spillOf(city, [...things.lights, ...busway.lamps, ...ways.lamps]);
  const keep = g => store.keep(g, SPAN.made, 45 /* towers are seen from everywhere */);
  // Den Gamle By and the greenhouses lie far from the start, so they are made when all else stands
  const afterStart = f => (lean.on ? builds : late).push(f);
  // These two builds cannot yield halfway through a frame. Include them in the initial Low shader pass.
  const signs = () => { const g = light(posts.build(mat)); g.updateMatrixWorld(true); scene.add(g); };
  if (lean.on) signs(); else everyHouse.then(() => afterStart(signs));
  let gardens = null; everyHouse.then(() => { const work = museumWest.build(), next = () => { const { value: g, done } = work.next(); if (!done) return afterStart(next); weatherizeAll(g.group, mat); lightAll(g.group); mirrorCars(); g.group.updateMatrixWorld(true); post.warm(g.group, scene, camera).then(() => arrive(() => { scene.add(g.group); keep(g.group); gardens = g; pack(); })); }; afterStart(next); });
  let tombs = null;
  const gravesReady = () => {
    const g = cemetery.build(); light(g.group); g.group.updateMatrixWorld(true);
    const add = () => { scene.add(g.group); keep(g.group); tombs = g; };
    if (lean.on) add(); else post.warm(g.group, scene, camera).then(() => arrive(() => { add(); pack(); }));
  };
  if (lean.on) gravesReady(); else everyHouse.then(() => afterStart(gravesReady));
  // Salling's roof terrace: fetched last, built in small steps
  let terrace = null; everyHouse.then(() => import('./rooftop.js')).then(m => { const work = m.build(city, mat, night), next = () => { const { value: g, done } = work.next(); if (!done) return afterStart(next); weatherizeAll(g.group, mat); lightAll(g.group); g.group.updateMatrixWorld(true); post.warm(g.group, scene, camera).then(() => arrive(() => { scene.add(g.group); keep(g.group); terrace = g; SALLING.tend = m.guests(); pack(); })); }; afterStart(next); });
  // Mindet and Sydhavnskvarteret. Until each has arrived the plain houses stand there
  const coming = new Set([HARBOUR, SOUTH, CITY, PIER, DOMES, PRISM, ...Object.values(NAMED).map(h => h.ids)]); plain.wait((x, z) => Object.values(NAMED).some(h => coming.has(h.ids) && Math.hypot(x - h.at[0], z + h.at[1]) < h.r + 60) || coming.has(HARBOUR) && Math.hypot(x - 485, z - 553) < 110 || coming.has(PIER) && Math.hypot(x - 630, z - 480) < 130 || coming.has(CITY) && Math.hypot(x - 110, z - 620) < 60 || coming.has(SOUTH) && Math.hypot(x - 245, z - 760) < 170 || coming.has(PRISM) && Math.hypot(x + 945, z + 200) < 90);
  const raise = (load, ids) => everyHouse.then(load).then(m => { const work = m.build(city, mat, night, { folk: () => alive.cast }), next = () => { const { value: g } = work.next(); if (!g) return afterStart(next); weatherizeAll(g.group, mat); lightAll(g.group); g.group.updateMatrixWorld(true); post.warm(g.group, scene, camera).then(() => arrive(() => { scene.add(g.group); keep(g.group); g.far = 700; for (const o of g.group.children) { o.geometry.boundingBox || o.geometry.computeBoundingBox(); if (o.geometry.boundingBox.max.y > 45) o.userData.near = 6000; } /* the towers are seen from all over town */ south.push(g); world.block.push(...g.block); hits.add(g.block); things.lights.push(...g.lamps); coming.delete(ids); if (g.locals) alive.gather(g.locals); if (g.guests) KULBRO.tend = g.guests; pack(); })); }; afterStart(next); }).catch(e => console.warn('A quarter could not be built', e));
  raise(() => import('./mindet.js'), HARBOUR); raise(() => import('./sydhavn.js'), SOUTH); raise(() => import('./citytower.js'), CITY); raise(() => import('./dlg.js'), PIER); raise(() => import('./domen.js'), DOMES); raise(() => import('./prismet.js'), PRISM);
  raise(() => import('./ridehuset.js'), NAMED.ridehuset.ids); raise(() => import('./politi.js'), NAMED.politi.ids); raise(() => import('./europahuset.js'), NAMED.europahuset.ids); raise(() => import('./toldboden.js'), NAMED.toldboden.ids); raise(() => import('./mejlborg.js'), NAMED.mejlborg.ids); raise(() => import('./johannes.js'), NAMED.johannes.ids);
  raise(() => import('./pakhus.js'), NAMED.pakhus.ids); raise(() => import('./godsbanen.js'), NAMED.godsbanen.ids); raise(() => import('./ix.js'), NAMED.ix.ids); raise(() => import('./aarch.js'), NAMED.aarch.ids); raise(() => import('./koen.js'), NAMED.koen.ids); raise(() => import('./folkestedet.js'), NAMED.folkestedet.ids); raise(() => import('./kaserne.js'), NAMED.kaserne.ids); raise(() => import('./klintegaarden.js'), NAMED.klint.ids); raise(() => import('./kommune.js'), NAMED.kommune.ids); raise(() => import('./voxhall.js'), NAMED.voxhall.ids); raise(() => import('./kunsthal.js'), NAMED.kunsthal.ids); raise(() => import('./turbinehallen.js'), NAMED.turbinehallen.ids); raise(() => import('./filmhus.js'), NAMED.filmhus.ids); raise(() => import('./jaegergaarden.js'), NAMED.jaegergaarden.ids); raise(() => import('./samso.js'), NAMED.samso.ids); raise(() => import('./museer.js'), NAMED.museer.ids); raise(() => import('./klostervangen.js'), NAMED.klostervangen.ids); raise(() => import('./markus.js'), NAMED.markus.ids); raise(() => import('./katedral.js'), NAMED.katedral.ids); raise(() => import('./dgi.js'), NAMED.dgi.ids); raise(() => import('./statsbib.js'), NAMED.statsbib.ids); raise(() => import('./prispark.js'), NAMED.prispark.ids);
  raise(() => import('./salling.js'), NAMED.salling.ids); raise(() => import('./havnebad.js'), NAMED.havnebad.ids); raise(() => import('./regina.js'), NAMED.regina.ids); raise(() => import('./grundfos.js'), NAMED.grundfos.ids);
  raise(() => import('./vesterbro.js'), NAMED.vesterbro.ids); raise(() => import('./perle.js'), NAMED.perle.ids); raise(() => import('./moelleparken.js'), NAMED.moelle.ids); raise(() => import('./hipsterhoej.js'), NAMED.hipster.ids);
  raise(() => import('./elviras.js'), NAMED.elviras.ids); raise(() => import('./via.js'), NAMED.via.ids); raise(() => import('./traehavn.js'), NAMED.traehavn.ids);
  raise(() => import('./moellestien.js'), NAMED.moellestien.ids); raise(() => import('./paradis.js'), NAMED.paradis.ids); raise(() => import('./mediehus.js'), NAMED.mediehus.ids); raise(() => import('./havnehusene.js'), NAMED.havnehusene.ids);
  raise(() => import('./storehavnehus.js'), NAMED.storehavnehus.ids); raise(() => import('./centralvaerkstedet.js'), NAMED.centralvaerkstedet.ids); raise(() => import('./brobjerg.js'), NAMED.brobjerg.ids); raise(() => import('./knudris.js'), NAMED.knudris.ids);
  raise(() => import('./mejlen.js'), NAMED.mejlen.ids); raise(() => import('./trods.js'), NAMED.trods.ids); raise(() => import('./mengel.js'), NAMED.mengel.ids); raise(() => import('./jyske.js'), NAMED.jyske.ids);
  raise(() => import('./skou.js'), NAMED.skou.ids);
  raise(() => import('./atlantic.js'), NAMED.atlantic.ids); raise(() => import('./pressejernet.js'), NAMED.pressejernet.ids); raise(() => import('./postpalaeet.js'), NAMED.postpalaeet.ids); raise(() => import('./nikolaj.js'), NAMED.nikolaj.ids);
  raise(() => import('./arrest.js'), NAMED.arrest.ids); raise(() => import('./ceresplaza.js'), NAMED.ceresplaza.ids); raise(() => import('./kollegiet.js'), NAMED.kollegiet.ids); raise(() => import('./aeggepakkeriet.js'), NAMED.aeggepakkeriet.ids);
  raise(() => import('./gruppe38.js'), NAMED.gruppe38.ids); raise(() => import('./generationernes.js'), NAMED.generationernes.ids); raise(() => import('./pakhusene.js'), NAMED.pakhusene.ids); raise(() => import('./nordrekapel.js'), NAMED.nordrekapel.ids);
  raise(() => import('./knudstorv.js'), NAMED.knudstorv.ids); raise(() => import('./klostertorv.js'), NAMED.klostertorv.ids); raise(() => import('./jaegergaard.js'), NAMED.jaegergaard.ids); raise(() => import('./frederiks.js'), NAMED.frederiks.ids);
  raise(() => import('./wormhus.js'), NAMED.wormhus.ids); raise(() => import('./officersbygningen.js'), NAMED.officers.ids); raise(() => import('./aarhusgaarden.js'), NAMED.aarhusgaarden.ids); raise(() => import('./hejmdal.js'), NAMED.hejmdal.ids);
  raise(() => import('./kampanilen.js'), NAMED.kampanilen.ids); raise(() => import('./nicolinehus.js'), NAMED.nicolinehus.ids);
  raise(() => import('./ostbane.js'), NAMED.ostbane.ids); raise(() => import('./meulengracht.js'), NAMED.meulengracht.ids); raise(() => import('./romerhus.js'), NAMED.romerhus.ids); raise(() => import('./ship.js'), NAMED.ship.ids); raise(() => import('./sejl.js'), NAMED.sejl.ids); raise(() => import('./bestseller.js'), NAMED.bestseller.ids);
  raise(() => import('./rutebil.js'), NAMED.rutebil.ids); raise(() => import('./streetfood.js'), NAMED.streetfood.ids); raise(() => import('./biograf.js'), NAMED.biograf.ids); raise(() => import('./connection.js'), NAMED.connection.ids);
  raise(() => import('./smykkeskrinet.js'), NAMED.smykkeskrinet.ids); raise(() => import('./retten.js'), NAMED.retten.ids); raise(() => import('./kloster.js'), NAMED.kloster.ids); raise(() => import('./badeanstalt.js'), NAMED.badeanstalt.ids); raise(() => import('./brandstation.js'), NAMED.brandstation.ids); raise(() => import('./scandinavian.js'), NAMED.scandinavian.ids); raise(() => import('./ceres.js'), NAMED.ceres.ids);
  // the light of shops and lamps on the ground, block by block (townmaps.js), as soon as the shops near by are known
  const allLight = everyHouse.then(() => { alive.shops(); audio.hearShops(); team.lamps(lampsOf()); maps.lamps((i, j, x0, y1) => team.spill({ i, j, x0, y1, w: 256, h: 256, ...outer?.shine(x0, y1), shops: SHOPS.filter(s => Math.abs(s[0] - x0 - 128) < 190 && Math.abs(s[1] - y1 - 128) < 190) }, d => arrive(() => maps.glow(d.i, d.j, d.d)))); }); Promise.all([allLight, folk]).then(team.rest);
  const nearTiles = under.size;
  await stage('Paving the streets', .88, 0, nearTiles);
  const land = ground(rest, city, mat); scene.add(land.group); things.iron.add(rest.list); alive.seat(land.seats);
  lay = ({ k, land: d }) => arrive(() => { for (const m of tilesOf(d, mat)) { m.name = 'ground'; land.group.add(m); store.keep(m, SPAN.paved); farOff(m); } if (under.delete(k)) { loadCount(nearTiles - under.size, nearTiles); if (!under.size) paved(); } });
  soil.splice(0).forEach(lay); await needs(firm);
  await stage('Waiting for the houses', .89); await needs(standing);
  // everything else that is large and does not move
  for (const g of [bridge, sights, oldTown, underpass, letbane, library, museum, music, busway, ways, islands, triangles, campus, marina, roofTops, katolsk, hall, inns, ...south, tops, things, shop]) keep(g.group); for (const m of plain.meshes) store.keep(m, Infinity);
  lightAll(scene);
  // Whoever is not ready half a second after everything else fades in later: the start does not wait for more
  if (hands) { await stage('Dressing the people', .895); await atMost(Promise.all([folk, hands.then(h => h.filled)]).catch(() => {}), 500); await updatePeople(); }
  await stage('Compiling shaders', .9); pose(.016); shop.tick?.(.016); alive.tick(.016, me, camera);
  things.tick(0, camera); tombs?.tick(camera); plain.tick(camera.position); scene.updateMatrixWorld(true); store.prime(camera.position);
  // Draw the outer map while the GPU compiles. Building its paths on the first drive can block a whole second.
  outer = wards({ scene, city, cells, maps, store, team, arrive, mat, wet: land.wet, plain, homes: town1, things, alive, world, hits, solid, falling: () => falling, spans: SPAN, changed() { abroad = outer.here.flatMap(t => t.roads); beyond = null; delete lanes.true; delete lanes.false; }, failed: t => note('load', 'A tile of the outer town could not be fetched: ' + t.k) }); everyHouse.then(() => outer.begin(() => list.widen(outer, arrive)));
  // Include late arrivals and the material variants used by traffic before revealing the street.
  await finishCompilation();
  await stage('Drawing the first frame', .99);
  if (lean.on) post.prepared(); else toCard(alive.group);
  post.render(scene, camera);
  function applyGraphics(k) {
    note('you', 'Setting changed' + (k ? ': ' + k : ''));
    if (!k || k === 'scale' || k === 'autoScale') sharp();
    if (!k || k === 'fog') applyFog();
    glass();
    if (!k || k === 'shadows') sun.castShadow = S.shadows;
    if (sun.shadow.mapSize.x !== S.shadowSize) {
      sun.shadow.mapSize.set(S.shadowSize, S.shadowSize);
      sun.shadow.map?.dispose(); sun.shadow.map = null;
    }
  }
  async function switchGraphics(old, step, count) {
    const gl = renderer.getContext(), previous = new Set(renderer.info.programs);
    keys.clear(); post.first.reset(); post.forget();
    applyGraphics();
    await step(2, 'Compiling shaders');
    // A shadow resolution change alone does not affect the city's programs.
    const recompile = old.shadows !== S.shadows || (lean.on && old.rooms !== S.rooms);
    const jobs = [post.compileEffects(camera)];
    if (S.rooms && !crowded) jobs.push(behind());
    if (recompile) jobs.push(post.compile(nave.inside ? nave.inn.scene : scene, camera));
    // A driver reset can leave compileAsync waiting for programs that no longer exist.
    let lost;
    const interrupted = new Promise((_, reject) => {
      lost = () => reject(Error('The graphics context was lost.'));
      renderer.domElement.addEventListener('webglcontextlost', lost);
      if (gl.isContextLost()) lost();
    });
    try { await showCompilation(renderer, Promise.race([Promise.all(jobs), interrupted]), count, previous); }
    finally { renderer.domElement.removeEventListener('webglcontextlost', lost); }
    await step(3, 'Drawing the first frame');
    if (nave.inside) nave.show(camera);
    else { if (S.rooms && dressed) crowded?.(); post.render(scene, camera); }
    await step(4, 'Waiting for the graphics card');
    await waitForPicture(gl);
    if (gl.isContextLost()) throw Error('The graphics context was lost.');
    last = mark = performance.now(); frames = 0;
  }
  gfx = panel(S, {
    apply(k) { applyGraphics(k); if ((!k || k === 'rooms') && S.rooms && !crowded) behind(); },
    switchGraphics, button: tool('graphics'), hardware: { card: LOG.run.card, renderer, scene, store, targets: () => [...post.targets(), sun.shadow.map] }, world: { times: TIMES.map(t => t.n[0].toUpperCase() + t.n.slice(1)), skies: SKIES, time: () => time, sky: () => wx, setTime, setSky: setWeather } });
  $('#bar i').style.width = '100%'; $('#load').style.opacity = 0; $('#load').style.pointerEvents = 'none'; $('#hud').hidden = false;
  let last = performance.now(), frames = 0, mark = last; const T0 = last;
  const church = new THREE.Sphere(new THREE.Vector3(), 75), cone = new THREE.Frustum(), pv = new THREE.Matrix4(), floodlit = c => { if (!(night.value > 0)) return false; cone.setFromProjectionMatrix(pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem, c.reversedDepth); return [W.wFlood, W.wFlood2].some(b => { church.center.set(b.value.x, 35, b.value.y); return cone.intersectsSphere(church); }); };
  // from street level the houses hide what lies far up the hill (and down it again), so tiles over 700 m away are not drawn; from the air they are
  const theirs = new Set(south.map(g => g.group)); /* these have their own distance in hideFar: with two rules a piece is hidden and shown again at every look */ farOff = o => { if (!o.isMesh || o.isInstancedMesh || theirs.has(o.parent) || !o.geometry.attributes.position || !o.visible) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const own = /^(houses|ground|distant)/.test(o.name) /* stored from its own zero point */; if (!own && o.matrixWorld.elements[12] !== 0) return; const s = o.geometry.boundingSphere.clone(); if (own) s.center.add(o.position); if (!(s.radius < 200 && s.radius > 20)) return;
    if (rise(s.center.x, -s.center.z) > .3) hillside.push([o, s]); else if (-s.center.z < 620) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); if (o.geometry.boundingBox.max.y < 42) lowland.push([o, s]); } }; scene.traverse(farOff);
  let hillT = 0, sunk = false; const abroadNow = (p, rim = 160) => p.x < X0 + rim || -p.z < Y0 + rim || p.x > city.frame[2] - rim || -p.z > city.frame[3] - rim, hideFar = () => { if (hillT-- > 0) return; hillT = 12; const p = camera.position, aloft = p.y - lift(p.x, -p.z) > 22, high = aloft || abroadNow(p) /* from the outer town one looks down on the old one */, wide = aloft || abroadNow(p, 0); /* but at Frederiks Plads, just inside the edge, one stands in a street like any other */ for (const g of south) for (const o of g.group.children) { const s = o.boundingSphere || o.geometry?.boundingSphere; if (s && o.frustumCulled) o.visible = tmpV.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(p) - s.radius < ((o.userData.near || 0) * further || (wide ? 2500 : g.far)); } let count = 0; for (const [o, s] of hillside) { const was = o.visible; o.visible = high || s.center.distanceTo(p) - s.radius < (s.center.x < -640 ? 430 : 700) * further;  if (o.visible && !was) count++; } /* and from Trøjborg and Riis Skov the same goes for the old town far below, but for its towers */ const up = !high && -p.z > 1150 && p.x > -60; if (up || sunk) for (const [o, s] of lowland) o.visible = !up || s.center.distanceTo(p) - s.radius < 700 * further; sunk = up; if (count) note('scene', 'Far houses came into view', loadCount); };
  // what can be knocked over. The worker for it is fetched when all houses and people are there
  const falling = physics({ scene, world, city, grid: { cells, GW, GH, CELL, X0, Y0 }, S, phone: lean.on, alive, stops: world.block }); Promise.all([everyHouse, folk]).then(() => arrive(() => { if (lean.level < 2) falling.load(); alive.limber(light, m => post.warm(m, scene, camera)); })); bent = yielding({ scene, falling, hits, lamps: things.lights, signals: alive.agents.lights });
  // its landmarks built by hand
  const sites = handmade({ scene, mat, night, outer, world, hits, plain, store, arrive: buildLater, things, people: () => alive, ledges: nave.ledges, reach: lean.on ? .6 : further, dress(g) { weatherizeAll(g, mat); lightAll(g); mirrorCars(); }, warm: g => post.warm(g, scene, camera) });
  // First what the last hits took from the speed, then on: the other way round it would be counted twice. Wedged chairs slow a car, they do not stop it dead or throw it back
  const knock = dt => { const p = tour.on && !tour.wild || mode === 'fly' || nave.inside || nave.ledge ? null : mode === 'drive' ? me : walker.p, push = falling.taken(), hard = falling.hard; falling.hard = null; if (hard && p === me && Math.hypot(hard[0], hard[1]) > .05) { // another car: the two share the speed, and a blow off the middle turns both
      const c = Math.cos(me.h), s = Math.sin(me.h), v = Math.hypot(me.v, me.side), k = Math.min(1, (v + 2) / Math.hypot(hard[0], hard[1])), e = hard[0] * k, n = -hard[1] * k; me.v += e * c + n * s; me.side += n * c - e * s; me.x += e * dt; me.y += n * dt; /* this step was taken at the old speed */ me.w = Math.max(-2.2, Math.min(2.2, (me.w || 0) + (hard[2] || 0) * .6)); { const across = n * c - e * s; if (Math.abs(across) > 5 && !me.over) me.over = { a: 0, va: trip(across, me.ride) * .7 }; } /* a very hard blow from the side */ const blow = Math.hypot(e, n); me.thump = Math.max(me.thump, Math.min(1, blow * .5)); me.nodV -= Math.min(1.2, blow * .16) * Math.sign(me.v || 1); }
    if (push && p) { const heavy = p === me ? 1 : 2.5; let e = push[0] * heavy, n = -push[1] * heavy; const hit = Math.hypot(e, n), vx = p === me ? Math.cos(me.h) * me.v - Math.sin(me.h) * me.side : p.vx, vy = p === me ? Math.sin(me.h) * me.v + Math.cos(me.h) * me.side : p.vy, v = Math.hypot(vx, vy), most = Math.min(v, (p === me ? 13 : 60) * dt), k = hit > most ? most / hit : 1; e *= k; n *= k;
      if (p === me) { const c = Math.cos(me.h), s = Math.sin(me.h); me.v += e * c + n * s; me.side += n * c - e * s; if (hit > .03) me.thump = Math.max(me.thump, Math.min(1, hit * 2.2)); } else { p.vx += e; p.vy += n; } p.x += e * dt; p.y += n * dt; }
    if (p === me) for (const contact of falling.contacts) { audio.impact(...contact); if (contact[0] === 'car') crumple(contact[1], contact[4]); }
    falling.contacts.length = 0;
    for (const [t, x, y, v, cracked] of falling.blows) {
      alarm.start(t, v); smash(x, y, v);
      if (cracked) audio.impact('carGlass', v, x, y);
    }
    falling.blows.length = 0;
    falling.tick(dt, p, mode === 'drive' ? 'car' : 'foot', camera); bent.tick(dt, camera, me); alarm.tick(dt, p || who()); windows.tick(dt, p || who()); };
  // in the cathedral the town stands still and is not drawn
  const indoors = (now, began) => { const real = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now; if (!window.PAUSE && !guide?.reading) { if (tour.on && !held) tour.step(real); if (!nave.step(real, on, tour.on, held && MOMENT)) { clock.end(); return; } walker.aim(camera, tmpV); if (tour.on) tour.hold(camera, now / 1000); hud(real); } else audio.pause(); nave.show(camera); count(now); clock.end(); frame(now, performance.now() - began, renderer.info); drawGraph(); };
  const count = now => {
    // An open card pauses pose(). Let the new flight camera render first.
    if (guideArrival && !stayed) {
      const show = guideArrival;
      guideArrival = null;
      if (mode === 'fly' && !tour.on && !list.open && !bound) show();
    }
    if (guide?.on) guide.tick(now, tour.on || list.open || !!bound || gfx?.busy);
    // Time spent setting up a new view says little about its rendering cost.
    if (lean.on && tour.on && tour.black) { frames = 0; mark = now; return; }
    frames++;
    if (now - mark <= 1000) return;
    const fps = frames * 1000 / (now - mark), ratio = renderer.getPixelRatio();
    const text = Math.round(fps) + ' fps · ' + (renderer.info.render.triangles / 1e6).toFixed(1) + 'M triangles · ' + renderer.info.render.calls + ' draws' + (S.autoScale ? ' · ' + ratio.toFixed(2) + '×' : '');
    fpsDisplay.stats(text);
    gfx.stats(text);
    if (S.autoScale && !window.PAUSE && !document.hidden && now - mark < 1500) {
      const next = adjust(fps, ratio, limit());
      if (next !== ratio) pendingScale = next;
    }
    frames = 0; mark = now;
  };
  // what follows the player: houses, shapes, the maps of the town and its grids
  const soon = new THREE.Vector3(); let tidied = 0, followed = 0, stayed = 0; /* after a jump the last picture stays until the ground there has come, 0.4 s at most */ const follow = now => { const p = who(); const to = bound?.guideTarget || (tour.black ? null : tour.next || null); const changing = !!bound?.guideTarget || (lean.on && tour.on && tour.black);
    outer.tick(p, bound || to, changing);
    sites.tick(p, held ? MOMENT : Math.min(.1, Math.max(0, now - followed) / 1000), (now - lost) / 1000, to, changing);
    under2(); town1.tick(p.x, p.y, to); plain.tick(camera.position); if (store.tick(camera.position, to && soon.set(to.x, to.z, -to.y))) stayed = performance.now() + 400; if (stayed && (performance.now() > stayed || !store.lacks(camera.position, 60))) stayed = 0; maps.tick(p.x, p.y, Math.min(.1, Math.max(0, (now - followed) / 1000))); followed = now; if (now - tidied > 1500) { tidied = now; letGo(renderer); cells.trim(p.x - X0, p.y - Y0, SPAN.grid); if (dark) { dark = false; maps.again(); alive.shops(); audio.hearShops(); } LOG.run.place = `${Math.round(p.x)}, ${Math.round(p.y)}, ${mode}`; } };
  const clock = timer(renderer.getContext()), tick = now => {
    if (gfx.busy) return;
    const began = performance.now();
    if (tour.on) tour.turn?.();
    if (pendingScale && !showing()) { renderer.setPixelRatio(pendingScale); pendingScale = null; }
    clock.begin();
    if (held) { const p = who(); lost += Math.max(0, now - last); if (Math.hypot(p.x - held.x, p.y - held.y) > 60) freeze(false); /* somewhere else at once, from the map: nobody would be there */ else { held.x = p.x; held.y = p.y; } }
    const betweenClips = lean.on && tour.on && tour.black;
    const budget = betweenClips || bound?.guideTarget ? 14 : 3;
    let added = 0;
    while (performance.now() - began < budget) {
      const job = late.shift() || (!showing() && builds.shift());
      if (!job) break;
      job(); added++;
    }
    if (added) note('load', 'Piece of the town added', added);
    wireless.tick(Math.max(0, Math.min(.1, (now - last) / 1000)), mode === 'drive' && !tour.on && !nave.inside && !window.PAUSE && !held, S.sound);
    updatePeople();
    if (nave.inside && tour.on && !tour.turn) nave.out(false); if (nave.inside) { indoors(now, began); return; } hideFar(); follow(now); paintMat.userData.u.crew.value = mode === 'drive' ? 1 : 0; gardens?.tick(camera); tombs?.tick(camera); terrace?.tick(camera); const real = Math.max(0, Math.min(.1, (now - last) / 1000)) * (tour.on && tour.pace || 1); last = now; const n = Math.max(1, Math.ceil(real / .0085)); if (!window.PAUSE && !guide?.reading) { const step = held ? MOMENT : real, seen = held ? held.at : who(); blow(step, shownLook.gale, camera); strung.tick(step, camera); if (!tour.on) easeBack(real); else if (!held) tour.step(real); if (held && (tour.on || mode === 'drive') || tour.on && !tour.real) ; else if (mode === 'drive') for (let i = 0; i < n; i++) drive(real / n); else walker[mode](real, on); if (!held) knock(real); pose(real); held ? audio.pause() : listen(real); nave.tick(real, tour.on ? !!tour.inward : mode === 'walk', camera); shop.tick?.(step); sights.tick(); oldTown.tick(); underpass.tick?.(); bridge.tick?.(); library.tick(); museum.tick(); music.tick(); busway.tick(); ways.tick(); islands.tick(); triangles.tick(); for (const g of south) g.tick(step); letbane.tick(step, seen, alive.agents); alive.tick(step, seen, camera); mine.x = me.x; mine.y = me.y; mine.z = me.z; mine.h = me.h; mine.v = held ? held.car.v : me.v; mine.stop = paintMat.userData.u.brake.value > 0; mine.dry = me.covered; mine.up = me.up; mine.blue = !!(me.ride.blue && me.blue); mine.call = mine.blue && mode === 'drive'; if (me.ride.blue) paintMat.userData.u.says.value = mine.says || 0; if (alive.flock.flap) { alive.agents.flap = alive.flock.flap; alive.flock.flap = 0; } splash.tick([mine, ...alive.agents.cars.filter(a => a.p)], camera); { const w = post.screen, wet = view === 2 && mode === 'drive' ? W.wRain.value * (me.covered ? 0 : 1) : 0; w.drops.value += (wet - w.drops.value) * Math.min(1, real * (view === 2 ? 2 : 50)); if (glance.yaw) w.drops.value = Math.min(w.drops.value, wet * Math.max(0, 1 - Math.abs(glance.yaw) * 1.6)); /* the wipers sit in front, not where one looks */ w.time.value = (w.time.value + step) % 1450; } const t = (now - T0 - lost) / 1000; hall.tick(t); inns.tick(); W.wTime.value = t % 3600; dome.position.copy(camera.position); W.uFloodNear.value = floodlit(camera) ? 1 : 0; mess.tick(camera); crowns.tick(camera); things.tick(t, camera); marina.tick(t, camera); lamps(real); hud(real); } else audio.pause(); if (S.rooms && dressed && camera.position.y - lift(camera.position.x, -camera.position.z) < 80) crowded?.(); /* from higher up nobody can be seen behind a window */ if (!stayed) post.render(scene, camera); count(now); clock.end(); frame(now, performance.now() - began, renderer.info); drawGraph(); };
  // everything that moves near the camera, for the temporal anti-aliasing: who, where, heading, half length, half width, height, and 1 for those with arms, legs or wings
  const moving = []; post.out.rain = rain; post.out.things = () => { moving.length = 0; const add = (...a) => moving.push(a), A = alive.agents, on = (p, l, w, h, limbs, z) => add(p, p.x, z ?? world.height(p.x, p.y, p.up), p.y, p.h, l, w, h, limbs); if (car.visible) add(me, me.x, car.position.y, me.y, me.h, model.t.L / 2 + .06, model.t.W / 2 + .14, model.t.H + .25);
    for (const a of A.cars) if (a.p) { const t = alive.types[a.type].t; on(a, t.L / 2 + .06, t.W / 2 + .14, large(a.type) ? 3.7 : a.type === 'van' || a.type === 'ambu' ? 2.7 : 1.8, 0, lift(a.x, a.y)); } for (const a of A.walkers) if (a.p) on(a, .5, .5, 2.1, 1); for (const l of [A.sitters, A.standers]) for (const a of l) if (Math.hypot(a.x - camera.position.x, a.y + camera.position.z) < 22) add(a, a.x, a.z ?? .12 + lift(a.x, a.y), a.y, a.h, .5, .5, 2.1, 1); for (const a of A.bikes) if (a.p) on(a, 1, .4, 2.05, 1, lift(a.x, a.y)); for (const s of alive.stops) if (s.go !== undefined) add(s, s.X, world.height(s.X, s.Y), s.Y, s.h2 ?? s.h, .7, .5, 2, 1);
    if (trains.train) for (const c of trains.train.cars) { const b = trains.train.boxes[c]; if (Math.hypot(b.x - who().x, b.y - who().y) < 600) add(b, b.x, b.z, b.y, b.h, 9.9, 1.6, 3.8); }
    for (const t of letbane.trams) t.cars.forEach((g, i) => { if (g.visible) add(g, g.position.x, g.position.y, -g.position.z, g.rotation.y, 3.8, 1.36, 3.6); }); falling.things(add); sites.folk(add); for (const f of alive.flock.live) for (const b of f.b) if (b.fly) add(b, b.x, b.z - .3, b.y, b.h, .45, .7, .9, 1); return moving; };
  // ---------- the bug report ----------
  const r2 = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v, some = (o, ...k) => Object.fromEntries(k.filter(q => o[q] !== undefined).map(q => [q, r2(o[q])]));
  const edge = (b, x, y) => { let d = 1e9; const g = b.r[0]; for (let i = 0, j = g.length - 1; i < g.length; j = i++) { const [ax, ay] = g[j], dx = g[i][0] - ax, dy = g[i][1] - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - ax - dx * u, y - ay - dy * u)); } return inside(x, y, g) ? 0 : d; }, house = b => ({ id: b.id, name: b.name, type: b.type, height: b.H, look: b.look, handmade: b.gone ? true : undefined });
  const near = (x, y, far) => city.buildings.filter(b => Math.hypot(b.c[0] - x, b.c[1] - y) < far + 90).map(b => [edge(b, x, y), b]).filter(q => q[0] < far).sort((a, b) => a[0] - b[0]);
  const state = () => { const p = who(), gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), place = nearest(p.x, p.y), around = l => l.filter(a => a.p && Math.hypot(a.x - p.x, a.y - p.y) < 60).map(a => ({ type: a.type, ...some(a, 'x', 'y', 'h', 'v') })); return {
    format: 1, when: new Date().toString(), address: location.origin + location.pathname, mode, view, indoors: nave.where, ledge: nave.ledge, street: place[0] < 60 ? place[1].n : '', player: some(p, 'x', 'y', 'z', 'h', 'tilt', 'v', 'up', 'air'), car: some(me, 'x', 'y', 'z', 'h', 'v', 'side', 'steer', 'up'), clip: tour.on ? tour.clips[tour.clip].name : undefined, carType: me.ride.type, carColour: '#' + paintMat.color.getHexString(), tour: tour.on ? { seconds: r2(tour.time) } : undefined,
    sky: { time: TIMES[time].n, weather: SKIES[wx], timeIndex: time, weatherIndex: wx }, camera: { position: camera.position.toArray().map(r2), quaternion: camera.quaternion.toArray(), fov: camera.fov, note: 'three.js: x east, y up, z south' }, settings: { ...S }, open: { map: list.open, graphics: gfx.open },
    window: { width: innerWidth, height: innerHeight, pixelRatio: devicePixelRatio, drawn: [gl.drawingBufferWidth, gl.drawingBufferHeight] }, computer: { browser: navigator.userAgent, graphics: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '', cores: navigator.hardwareConcurrency, memoryGB: navigator.deviceMemory }, drawing: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, shapes: renderer.info.memory.geometries, textures: renderer.info.memory.textures, shaders: renderer.info.programs?.length },
    loading: { secondsSinceStart: r2(performance.now() / 1000), piecesWaiting: late.length + builds.length, housesMissing: town1.waiting, housesHere: town1.here, shapes: store.sums(), lastFailure: LOG.last || undefined, ...Object.fromEntries(['ready', 'all houses', 'all light', 'all people'].map(n => [n, Math.round(performance.getEntriesByName(n)[0]?.startTime) || null])) },
    houses: near(p.x, p.y, 60).slice(0, 25).map(([d, b]) => ({ ...house(b), distance: r2(d) })), cars: around(alive.agents.cars), people: around(alive.agents.walkers), bikes: around(alive.agents.bikes) }; };
  // what lies at a spot of the picture (0 to 1 from the upper left corner)
  const point = async (u, v) => { const ray = new THREE.Raycaster(); camera.updateMatrixWorld(); ray.setFromCamera(new THREE.Vector2(u * 2 - 1, 1 - v * 2), camera); ray.far = 2000; const l = []; (nave.inside ? nave.inn.scene : scene).traverseVisible(o => { if (o.isMesh && o.material.colorWrite !== false && o !== dome && o !== sky && o !== rain && o.geometry?.attributes.position) l.push(o); }); const on = l.filter(o => !o.geometry.boundingSphere || o.isInstancedMesh || ray.ray.intersectsSphere(tmpS.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld))), hit = (await store.lend(on, () => ray.intersectObjects(on, false))).find(q => !q.object.material.isShaderMaterial || !q.object.material.transparent); if (!hit) return null;
    const { x, y: height, z } = hit.point, path = []; for (let q = hit.object; q?.parent; q = q.parent) path.unshift(q.name || q.type + q.parent.children.indexOf(q)); const b = near(x, -z, 1.5).find(q => height < q[1].H + (q[1].g || 0) + 6)?.[1]; return { x: r2(x), y: r2(-z), height: r2(height), distance: r2(hit.distance), mesh: path.join('/'), instance: hit.instanceId, facing: hit.face ? hit.face.normal.toArray().map(r2) : undefined, house: b && house(b) }; };
  const tmpS = new THREE.Sphere(); let stopped = 0; report = bugReport({ state, point, shot: () => new Promise(ok => { nave.inside ? nave.show(camera) : post.render(scene, camera); renderer.domElement.toBlob(ok, 'image/png'); }), onOpen() { walker.free(); keys.clear(); stopped = window.PAUSE; window.PAUSE = 1; note('you', 'Bug report opened'); }, onClose() { window.PAUSE = stopped; } });
  // back to where a report was made: await dev.restore(state). The world then stands still with the same camera; window.PAUSE = 0 sets it going
  const restore = o => { nave.cancel(); if (typeof o === 'string') o = JSON.parse(o); window.PAUSE = 0; if (tour.on) tour.free(false); const known = Object.fromEntries(Object.entries(o.settings || {}).filter(([k, q]) => typeof S[k] === typeof q)); Object.assign(S, known); sharp(); applyFog(); sun.castShadow = S.shadows; wx = o.sky.weatherIndex; setTime(o.sky.timeIndex); setMode(o.mode); if (o.carType) wear({ type: o.carType, colour: o.carColour }); Object.assign(me, { side: 0, steer: 0, ...o.car, v: 0 }); if (o.mode !== 'drive') Object.assign(walker.p, { up: undefined, tilt: 0, ...o.player, v: 0, vx: 0, vy: 0, vz: 0 }); if (o.indoors || o.cathedral) nave.go(o.indoors || 'cathedral', { ...o.player, z: o.player.z - 1.68 }); else if (o.ledge) nave.settle(); view = o.view; snap = true; pose(.016); window.PAUSE = 1; camera.position.fromArray(o.camera.position); camera.quaternion.fromArray(o.camera.quaternion); camera.fov = o.camera.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); post.forget(); return o.street; };
  fingers.start(); ready = true; store.begin(); LOG.ready(); behind(); performance.mark('ready'); everyHouse.then(() => performance.mark('all houses')); allLight.then(() => performance.mark('all light')); folk.then(() => performance.mark('all people')); renderer.setAnimationLoop(steady(tick)); window.dev = { wear, swap, inReach, getIn, alarm, windows, SHOPS, store, sites, cells, maps, homes: town1, plain, outer, team, nave, falling, letters, post, S, me, go, setTime, setWeather, setMode, visit, restore, report, PLACES, walker, solid, get mode() { return mode; }, W, camera, scene, renderer, alive, world, tick, letbane, audio, get tour() { return tour; }, clips: tour, look: { of: lookOf, mix: mixLook, show: showLook }, set view(v) { view = v; snap = true; }, city };
}
start().catch(e => { console.error(e); loadCount(); $('#msg').textContent = 'Could not start: ' + e.message; LOG.stopped(e.stack?.includes(e.message) ? e.stack : e.message + ' ' + (e.stack || '')); });
