// Packs the people for the game: motion and bodies with gzip, pictures as webp. Originals stay in data/people.
import fs from 'node:fs'; import zlib from 'node:zlib'; import { execFileSync } from 'node:child_process';
const from = 'data/people/', to = 'public/people/'; let a = 0, b = 0;
for (const f of fs.readdirSync(from)) {
  const src = from + f, base = f.replace(/\.[^.]+$/, ''); let out;
  if (/\.fbx$/.test(f)) { out = to + base + '.bin'; fs.writeFileSync(out, zlib.gzipSync(fs.readFileSync(src), { level: 9 })); }
  else if (/\.(png|jpg)$/.test(f)) { out = to + base + '.webp'; execFileSync('cwebp', ['-quiet', '-q', '80', '-m', '6', src, '-o', out]); } else continue;
  a += fs.statSync(src).size; b += fs.statSync(out).size;
}
console.log(`people ${(a / 1e6).toFixed(1)} MB -> ${(b / 1e6).toFixed(1)} MB`);
