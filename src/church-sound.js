// The cathedral's own sound: a long echo for the steps, the town far away behind the walls, and somebody practising quietly on the organ. All made here, no recordings.
let N = null; const rnd = () => Math.random() * 2 - 1;
function make(ac, to) {
  const L = Math.floor(ac.sampleRate * 5.2), echo = ac.createBuffer(2, L, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = echo.getChannelData(c); let low = 0; for (let i = 0; i < L; i++) { const t = i / ac.sampleRate, k = Math.min(1, .06 + .9 * Math.exp(-t * 1.5)); low += (rnd() - low) * k; d[i] = low * Math.exp(-t * 1.35) * Math.min(1, t / .025) * (.35 + .65 * k); } for (const [t, a] of [[.031, .5], [.047, .42], [.083, .3], [.128, .22]]) d[Math.floor((t + c * .004) * ac.sampleRate)] += a; }
  const hall = ac.createConvolver(), wet = ac.createGain(), all = ac.createGain(), organ = ac.createGain(), side = ac.createStereoPanner(); hall.buffer = echo; all.gain.value = 0; wet.gain.value = .85; organ.gain.value = .05; hall.connect(wet); wet.connect(all); organ.connect(side); side.connect(hall); organ.connect(all); all.connect(to);
  // the stillness of a large room
  const air = ac.createBufferSource(), n = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = n.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) { q += (rnd() - q) * .02; d[i] = q * Math.min(1, i / 9000, (d.length - i) / 9000); } air.buffer = n; air.loop = true; const ag = ac.createGain(); ag.gain.value = .10; air.connect(ag); ag.connect(all); air.start();
  const pipes = ac.createPeriodicWave(new Float32Array([0, 1, .42, .16, .22, .05, .07, .02, .06]), new Float32Array(9)); return { ac, hall, all, organ, side, pipes, next: 0, k: 0 };
}
// slow chords in a church mode, one voice moving at a time. Written for this, not taken from a hymn
const CHORDS = [[38, 50, 57, 62, 65], [36, 52, 55, 60, 64], [34, 50, 53, 58, 65], [41, 48, 57, 60, 65], [43, 50, 55, 58, 62], [38, 50, 57, 62, 66], [31, 50, 55, 59, 62], [33, 49, 52, 57, 64]];
function chord(t, long) { const { ac, organ, pipes } = N, c = CHORDS[N.k++ % CHORDS.length]; for (const [i, m] of c.entries()) for (const [mul, a] of i ? [[1, .2], [2, .07]] : [[1, .3], [.5, .16]]) { const o = ac.createOscillator(), g = ac.createGain(), at = t + i * .05; o.setPeriodicWave(pipes); o.frequency.value = 440 * 2 ** ((m - 69) / 12) * mul * (1 + rnd() * .0012); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(a, at + .22); g.gain.setValueAtTime(a, t + long - .1); g.gain.linearRampToValueAtTime(0, t + long + .25); o.connect(g); g.connect(organ); o.start(at); o.stop(t + long + .3); } }
const ease = (p, v, ac, k = .3) => p.setTargetAtTime(v, ac.currentTime, k);
export function enter(audio) { audio.town(.05); if (N) { audio.room(N.hall); N.next = 0; } }
export function leave(audio) { audio.town(1); audio.room(null); if (N) ease(N.all.gain, 0, N.ac, .25); }
export function tick(audio, dt, { u, w, h, volume }) {
  const { ac, master } = audio.nodes; if (!ac || ac.state !== 'running' || !master) return; if (!N) { N = make(ac, master); audio.room(N.hall); audio.town(.05); }
  ease(master.gain, volume * 1.5, ac); const door = Math.max(0, 1 - Math.max(0, u - 1) / 9); audio.town(.03 + .16 * door); ease(N.all.gain, .9 * (1 - .5 * door), ac, .2);
  const a = Math.atan2(-w, 10 - u) - h; N.side.pan.value = Math.max(-1, Math.min(1, -Math.sin(a) * .6)); ease(N.organ.gain, .035 + .05 / (1 + Math.abs(u - 10) / 18), ac);
  if (volume && ac.currentTime > N.next - .4) { const t = Math.max(ac.currentTime + .1, N.next), long = 2.6 + (N.k % 4 === 3 ? 1.8 : 0); chord(t, long); N.next = t + long + (N.k % 8 === 0 ? 9 : 0); }
}
