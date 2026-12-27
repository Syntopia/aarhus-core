// The black marks a sliding tyre leaves: one ring of short strips for the player's four wheels, the oldest overwritten first
import * as THREE from 'three';
const MOST = 700, WIDE = .085, STEP = .25;
export function skids(scene) {
  const pos = new Float32Array(MOST * 12), col = new Float32Array(MOST * 16), index = new Uint16Array(MOST * 6); for (let i = 0; i < MOST; i++) index.set([0, 1, 2, 2, 1, 3].map(k => i * 4 + k), i * 6);
  const geo = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), C = new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', P); geo.setAttribute('color', C); geo.setIndex(new THREE.BufferAttribute(index, 1)); geo.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#060606', vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  const last = [null, null, null, null]; let n = 0, full = false;
  // wheel i slides at x, y (height z): how black, 0 for not at all
  return (i, x, y, z, dark) => {
    const o = last[i]; if (!dark) { last[i] = null; return; } if (!o) { last[i] = { x, y, z, dark: 0 }; return; } const dx = x - o.x, dy = y - o.y, l = Math.hypot(dx, dy); if (l < STEP) return; if (l > 2) { last[i] = null; return; }
    const a = -dy / l * WIDE, b = dx / l * WIDE, a0 = o.a ?? a, b0 = o.b ?? b, k = n; pos.set([o.x + a0, o.z + .014, -o.y - b0, o.x - a0, o.z + .014, -o.y + b0, x + a, z + .014, -y - b, x - a, z + .014, -y + b], k * 12); for (let j = 0; j < 4; j++) col.set([1, 1, 1, j < 2 ? o.dark : dark], k * 16 + j * 4);
    for (const [t, w] of [[P, 12], [C, 16]]) { t.addUpdateRange(k * w, w); t.needsUpdate = true; } n = (n + 1) % MOST; full ||= n === 0; geo.setDrawRange(0, (full ? MOST : n) * 6); mesh.visible = true; last[i] = { x, y, z, dark, a, b };
  };
}
