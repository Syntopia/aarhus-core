// Shapes that lie far away leave the graphics card. Every large shape is packed once (gzip, by the browser and beside the page); then its plain numbers are let go,
// because the graphics card has its own copy. Beyond `far` metres the card lets go as well, and only the packed one is left until somebody comes near again.
// A shape that is away is hidden by its layers, not by `visible`, which others use (hideFar in main.js).
// The same packed copies bring everything back when the browser loses the graphics card.
import * as THREE from 'three';
import { free } from './lean.js';
const v = new THREE.Vector3(), SMALL = 48e3, MARGIN = 60; // bytes: smaller ones are not worth it; metres between leaving and coming back
// piece by piece: a copy of the whole shape would be one more thing in memory
const pack = async l => { const c = new CompressionStream('gzip'), out = new Response(c.readable).blob(), w = c.writable.getWriter(); try { for (const a of l) { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < b.length; i += 262144) await w.write(b.subarray(i, i + 262144)); } await w.close(); } catch (e) { out.catch(() => {}); throw e; } return out; }, unpack = b => new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
export function storehouse() {
  const all = new Map(), queue = []; let working = false, on = false, turn = 0, coming = 0; const out = { all, packed: 0 };
  const buffers = g => [...new Set([...Object.values(g.attributes).map(a => a.isInterleavedBufferAttribute ? a.data : a), ...g.index ? [g.index] : []])];
  const empty = e => { free(...e.h.map(h => h.b.array)); for (const h of e.h) h.b.array = h.none; e.plain = false; }, fits = e => { e.m.layers.mask = e.here ? e.mask : 0; };
  // the numbers may go when they are packed, and either on the card or not wanted there
  const settle = e => { if (e.blob && e.plain && (!e.here || e.sent === e.h.length) && !e.held) empty(e); };
  const work = async () => { if (working || !on) return; working = true; for (let e; (e = queue.shift());) { if (!all.has(e.m) || e.blob) continue; try { e.blob = await pack(e.h.map(h => h.b.array)); out.packed += e.blob.size; } catch (err) { console.warn('Could not pack a shape:', err); continue; } if (!all.has(e.m)) { out.packed -= e.blob.size; continue; } settle(e); await new Promise(ok => setTimeout(ok)); } working = false; };
  const open = async e => { if (e.plain) return; const d = await unpack(e.blob); if (e.plain || !all.has(e.m)) return; let at = 0; for (const h of e.h) { h.b.array = new h.none.constructor(d, at, h.n); at += h.bytes; } e.plain = true; };
  const leave = e => { e.here = false; e.sent = 0; fits(e); e.m.geometry.dispose(); settle(e); };
  const come = e => { if (e.busy) return; e.busy = true; coming++; open(e).then(() => { e.busy = false; coming--; if (all.has(e.m)) { e.here = true; e.sent = 0; fits(e); } }, err => { e.busy = false; coming--; console.warn('Could not open a shape:', err); }); };
  // every large shape below root. far: metres to its nearest point. What reaches higher than tall stays at any distance
  out.keep = (root, far, tall = Infinity) => { const used = new Map(); root.traverse(o => { if (o.isMesh) used.set(o.geometry, (used.get(o.geometry) || 0) + 1); });
    root.traverse(m => { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || all.has(m) || used.get(m.geometry) > 1 || !m.geometry.attributes.position) return; const g = m.geometry, list = buffers(g); if (list.some(b => !b.array || b.usage !== THREE.StaticDrawUsage) || Object.keys(g.morphAttributes).length || g.isInstancedBufferGeometry) return; const bytes = list.reduce((s, b) => s + b.array.byteLength, 0); if (bytes < SMALL) return;
      if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); list.sort((a, b) => b.array.BYTES_PER_ELEMENT - a.array.BYTES_PER_ELEMENT); // the wide ones first, so each begins at a place it may begin at
      const e = { m, far: g.boundingBox.max.y + m.matrixWorld.elements[13] > tall ? Infinity : far, bytes, mask: m.layers.mask, here: true, plain: true, sent: 0, blob: null, busy: false, held: 0, h: list.map(b => ({ b, n: b.array.length, bytes: b.array.byteLength, none: new b.array.constructor(0) })) }; for (const b of list) b.onUpload(() => { e.sent++; settle(e); }); all.set(m, e); queue.push(e); }); work(); };
  out.forget = m => { const e = all.get(m); if (e) { all.delete(m); if (e.blob) out.packed -= e.blob.size; } m.geometry.dispose(); };
  // from now on, when the start is over
  out.begin = () => { on = true; work(); };
  const gap = (e, p) => { const s = e.m.geometry.boundingSphere; return v.copy(s.center).applyMatrix4(e.m.matrixWorld).distanceTo(p) - s.radius; };
  // Hide distant shapes before the first upload. They still have their original arrays
  // until packing finishes, so they can be shown again immediately, even after a jump.
  out.prime = p => { for (const e of all.values()) if (e.here && gap(e, p) > e.far + MARGIN) leave(e); };
  // some of them for each picture. Those that are not packed yet stay. True when one has jumped
  // Whoever has jumped to another part of the town gets the nearest at once, all the others in order of distance
  const was = new THREE.Vector3(1 / 0), leap = p => { const l = []; for (const e of all.values()) if (!e.here && !e.busy && (e.plain || e.blob)) { const d = gap(e, p); if (d < e.far) l.push([d, e]); } l.sort((a, b) => a[0] - b[0]); for (const [d, e] of l) if (d < 160) come(e); rush = l.map(x => x[1]); };
  let rush = [];
  // to: where one is about to go
  out.tick = (p, to) => { const jumped = was.distanceToSquared(p) > 150 * 150; if (jumped) leap(p); was.copy(p); while (rush.length && coming < 6) { const e = rush.shift(); if (!e.here && all.has(e.m) && gap(e, p) < e.far) come(e); } const l = out.list ||= []; if (turn >= l.length) { l.length = 0; for (const e of all.values()) l.push(e); turn = 0; } for (const end = Math.min(l.length, turn + 60); turn < end; turn++) { const e = l[turn]; if (e.far === Infinity || !all.has(e.m) || (e.here && !e.blob)) continue; const d = to ? Math.min(gap(e, p), gap(e, to)) : gap(e, p); if (e.here) { if (d > e.far + MARGIN) leave(e); } else if (d < e.far && coming < 6) come(e); } return jumped; };
  // is something large within r metres still on its way?
  out.lacks = (p, r) => { for (const e of all.values()) if (!e.here && gap(e, p) < r) return true; return false; };
  // all numbers of these meshes for a moment, to look through them (the bug report, scripts/zfight.js)
  out.lend = async (meshes, use) => { const l = meshes.map(m => all.get(m)).filter(Boolean); for (const e of l) e.held++; try { const bad = (await Promise.allSettled(l.map(open))).find(r => r.status === 'rejected'); if (bad) throw bad.reason; return await use(); } finally { for (const e of l) { e.held--; settle(e); } } }; // several may borrow the same one
  // the card is new and empty
  out.again = p => { for (const e of all.values()) { e.sent = 0; if (e.plain) continue; e.here = false; fits(e); if (gap(e, p) < e.far) come(e); } };
  out.sums = () => { let card = 0, plain = 0, n = 0, away = 0; for (const e of all.values()) { if (e.sent) card += e.bytes; if (e.plain) plain += e.bytes; e.here ? n++ : away++; } return { cardMB: card / 1e6 | 0, plainMB: plain / 1e6 | 0, packedMB: out.packed / 1e6 | 0, here: n, away, waiting: queue.length }; };
  return out;
}
