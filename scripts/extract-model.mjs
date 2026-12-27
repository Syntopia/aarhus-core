// Reads the 2006 city model (DWG, UTM32/DVR90) and writes the faces in our area to data/model2006/faces.f32
// in the game's local metres: 13 floats per face = kind (1 roof, +2 small rooftop structure), 4 × (x, y, z).
import fs from 'node:fs';
import { LibreDwg, Dwg_File_Type } from '@mlightcad/libredwg-web';
import { utm, toLocal } from './geo.mjs';
const lib = await LibreDwg.create(), b = fs.readFileSync('data/model2006/bygninger.dwg');
const db = lib.convert(lib.dwg_read_data(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), Dwg_File_Type.DWG));
const [ax, ay] = utm(56.1505, 10.1865), [bx, by] = utm(56.1735, 10.217), [sx] = utm(56.1505, 10.1865), [, sy] = utm(56.1596, 10.217), out = [], feet = [], all = []; // all: every face in the model, for the outer town (outer.mjs)
for (const e of db.entities) {
  if (e.type !== '3DFACE') continue;
  const c = [e.corner1, e.corner2, e.corner3, e.corner4 ?? e.corner3];
  all.push((e.layer.includes('ROOF') ? 1 : 0) + (e.layer.includes('SUPER') ? 2 : 0), ...c.flatMap(p => [...toLocal(p.x, p.y), p.z]));
  { const q = [...c].sort((a, b) => a.z - b.z)[0], [x, y] = toLocal(q.x, q.y); if (!/ROOF|SUPER/.test(e.layer) && x > -1520 && x < 1220 && y > (x < -560 ? -100 : 180) && y < 2500) feet.push(x, y, q.z); } // where walls meet the ground: the hills (terrain.mjs)
  const south = () => { const [x, y] = toLocal(c[0].x, c[0].y); return x > -1190 && x < 1230 && y > -910 && y < 260; }; // the railway station, Godsbanen and the harbour
  if ((c[0].y < sy && c[0].x < sx || c[0].x < ax || c[0].x > bx || c[0].y < ay || c[0].y > by) && !south()) continue;
  out.push((e.layer.includes('ROOF') ? 1 : 0) + (e.layer.includes('SUPER') ? 2 : 0), ...c.flatMap(p => [...toLocal(p.x, p.y), p.z]));
}
fs.writeFileSync('data/model2006/faces.f32', Buffer.from(new Float32Array(out).buffer));
fs.writeFileSync('data/model2006/all.f32', Buffer.from(new Float32Array(all).buffer));
fs.writeFileSync('data/model2006/feet.f32', Buffer.from(new Float32Array(feet).buffer));
console.log('faces', out.length / 13, 'feet', feet.length / 3);
process.exit(0);
