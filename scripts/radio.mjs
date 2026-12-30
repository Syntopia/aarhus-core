// Has the songs of the car radio made by ACE Music V1 Flash on Hugging Face and packs them for the game (macOS: afconvert).
//   node scripts/radio.mjs nattog [seed]     one song; without a name all that are missing
// Needs HF_TOKEN in .env.local. It is sent to the Space's own address only and never printed. The untouched files stay in data/radio (not in version control), the packed ones go to public/radio.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { NEXT, SONGS } from './radio-songs.mjs';
const HOST = 'https://ace-music-ace-music-v1-flash.hf.space', token = fs.readFileSync('.env.local', 'utf8').match(/^HF_TOKEN=(\S+)/m)?.[1]; if (!token) throw Error('No HF_TOKEN in .env.local');
const auth = { 'X-HF-Authorization': 'Bearer ' + token }, [name, seed = '-1'] = process.argv.slice(2), RAW = 'data/radio', OUT = 'public/radio'; for (const d of [RAW, OUT]) fs.mkdirSync(d, { recursive: true });
async function make(s) {
  const post = await fetch(HOST + '/gradio_api/call/v2/compose', { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify({ caption: s.caption, lyrics: s.lyrics, seconds: s.seconds, seed: +seed }) });
  if (!post.ok) throw Error(`${s.id}: ${post.status} ${(await post.text()).slice(0, 300)}`); const { event_id } = await post.json();
  const res = await fetch(`${HOST}/gradio_api/call/compose/${event_id}`, { headers: auth }), text = await res.text(), done = text.match(/event: complete\s*\ndata: (.*)/); if (!done) throw Error(`${s.id}: ${text.slice(-400)}`);
  const [r] = JSON.parse(done[1]), url = new URL(r.mp3_url, HOST); if (url.origin !== HOST) throw Error('Unexpected address ' + url.origin);
  const f = await fetch(url, { headers: auth }); if (!f.ok) throw Error(`${s.id}: file ${f.status}`); fs.writeFileSync(`${RAW}/${s.id}.mp3`, Buffer.from(await f.arrayBuffer())); console.log(s.id, String(r.status).slice(0, 200));
}
const pack = s => { execFileSync('afconvert', [`${RAW}/${s.id}.mp3`, `${OUT}/${s.id}.m4a`, '-f', 'm4af', '-d', 'aac', '-b', '112000', '-q', '127']); console.log(s.id, (fs.statSync(`${OUT}/${s.id}.m4a`).size / 1e6).toFixed(2) + ' MB'); };
for (const s of [...SONGS, ...NEXT].filter(s => name ? s.id === name : !fs.existsSync(`${RAW}/${s.id}.mp3`))) { try { await make(s); pack(s); } catch (e) { console.log(e.message); process.exitCode = 1; } }
