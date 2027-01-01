import { randomFigure } from './variations.js';

// A spawn has a serial of its own. Never consume the simulation's random stream,
// even when we need to rebuild a wardrobe evicted from the graphics cache.
export function individual(id) {
  let state = id >>> 0;
  const random = () => {
    state = (state + 0x9e3779b9) >>> 0;
    let x = Math.imul(state ^ state >>> 16, 0x7feb352d);
    x = Math.imul(x ^ x >>> 15, 0x846ca68b);
    return ((x ^ x >>> 16) >>> 0) / 4294967296;
  };
  const o = randomFigure(random);
  // Keep the coordinated palettes but vary dye lots and washable denim.
  const dye = (hex, spread) => {
    const scale = 1 + (random()-.5)*spread;
    return '#'+hex.slice(1).match(/../g).map(pair =>
      Math.min(255,Math.round(parseInt(pair,16)*scale*(.92+.16*random()))).toString(16).padStart(2,'0')
    ).join('');
  };
  o.top = dye(o.top,.42);
  o.pants = dye(o.pants,.35);
  o.hair = dye(o.hair,.24);
  o.light = true;
  return o;
}

// A second index for the same skinned vertices. Merge details smaller than
// a few pixels in the distance, preserving seams between clothes and skin.
// One vertex-coloured draw then suffices for the whole person.
export function distanceMesh(g) {
  const { position, uv, color } = g.attributes;
  const near = g.index.array, index = new near.constructor(near.length*2);
  const mapped = new Uint16Array(position.count), tint = new Uint8ClampedArray(position.count*3);
  const cells = new Map();
  index.set(near);
  let length = near.length;
  for (const {start,count,materialIndex:part} of g.groups) {
    cells.clear();
    for (let i=start; i<start+count; i+=3) {
      // The scalp and solid hair masses carry the distant silhouette.
      // Lashes, the lip lining and loose ribbons create tinted spikes
      // when their vertices are clustered with the outer locks.
      if(part===2){
        const u=uv.getX(near[i]);
        if(u>=12||u>=10&&u<11||u>=6&&u<7)continue;
      }
      const first = length;
      for (let j=i; j<i+3; j++) {
        const k = near[j];
        if (!mapped[k]) {
          const skin = part===1 || (part===2 && uv.getX(k)<1);
          const step = part===0 ? 4.5 : 3.5;
          const x = Math.round(position.getX(k)/step), y = Math.round(position.getY(k)/step);
          const z = Math.round(position.getZ(k)/step);
          const key = x + 256*y + 65536*z + (skin ? 1<<24 : 0);
          if (!cells.has(key)) cells.set(key,k+1);
          mapped[k] = cells.get(key);
          if(part===2&&uv.getX(k)>=11&&uv.getY(k)>=2){
            const dye=g.userData.fibreTint;
            const shade=238*Math.hypot(color.getX(k),color.getY(k),color.getZ(k));
            tint[k*3]=dye.r*shade;
            tint[k*3+1]=dye.g*shade;
            tint[k*3+2]=dye.b*shade;
          }else{
            // Hands already carry the same linear dye as the forearm.
            const face=part===2&&skin;
            tint[k*3] = color.getX(k)*(face ? 163 : 238);
            tint[k*3+1] = color.getY(k)*(face ? 90 : 238);
            tint[k*3+2] = color.getZ(k)*(face ? 59 : 238);
          }
        }
        index[length++] = mapped[k]-1;
      }
      const a = index[first], b = index[first+1], c = index[first+2];
      if (a===b || b===c || a===c) length = first;
    }
  }
  return { index:index.slice(0,length), tint:new Uint8Array(tint.buffer) };
}
