// Shared by street props and bicycles, including the rig viewer.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const C = (g, c) => { g = g.index ? g.toNonIndexed() : g; const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
export const box = (w, h, d, x, y, z, c, ry = 0, rz = 0) => C(new THREE.BoxGeometry(w, h, d).rotateZ(rz).rotateY(ry).translate(x, y, z), c);
export const cyl = (r0, r1, h, x, y, z, c, seg = 8) => C(new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y + h / 2, z), c);
export const rod = (a, b, r, c, seg = 5) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(); return C(new THREE.CylinderGeometry(r, r, l, seg, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...A.add(B).multiplyScalar(.5).toArray()), c); };
export const merge = l => mergeGeometries(l);
