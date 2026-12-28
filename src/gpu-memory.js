// A snapshot for the open graphics panel. No hooks on WebGL or the render loop.
// The driver can allocate differently. Only textures with a live handle count;
// the store knows uploaded geometry even after it has released its CPU arrays.
import { TextureUtils } from 'three';

export function memorySnapshot({ renderer, scene, store, targets }) {
  const props = renderer.properties, seen = new Set(), materials = new Set(), buffers = new Set();
  const { cardMB, plainMB } = store.sums();
  let gpu = cardMB * 1e6, geometry = plainMB * 1e6;

  function texture(t) {
    if (!t?.isTexture || !props.has(t)) return;
    const { __webglTexture: handle, squeezed } = props.get(t);
    if (!handle || seen.has(handle)) return;
    const image = t.isCubeTexture ? t.image?.[0] : t.image;
    if (!image?.width || !image.height) return;
    seen.add(handle);
    const { width, height, depth = 1 } = image;
    let bytes;
    if (handle === squeezed) bytes = width * height; // BC5 and BC7
    else if (t.isDepthTexture) bytes = width * height * 4;
    else {
      try { bytes = TextureUtils.getByteLength(width, height, t.format, t.type); }
      catch { return; }
    }
    gpu += bytes * depth * (t.isCubeTexture ? 6 : 1) * (t.generateMipmaps ? 4 / 3 : 1);
  }
  function material(m) {
    if (!m || materials.has(m)) return;
    materials.add(m);
    for (const k in m) texture(m[k]);
    const uniforms = m.uniforms || (props.has(m) && props.get(m).uniforms);
    for (const k in uniforms) texture(uniforms[k]?.value);
  }
  function attribute(a) {
    const data = a?.isInterleavedBufferAttribute ? a.data : a;
    if (!data?.array || buffers.has(data)) return;
    buffers.add(data);
    gpu += data.array.byteLength;
    geometry += data.array.byteLength;
  }
  scene.traverse(o => {
    if (Array.isArray(o.material)) o.material.forEach(material);
    else material(o.material);
    if (!o.geometry || store.all.has(o) || !o.visible || !o.layers.mask) return;
    const g = o.geometry;
    attribute(g.index);
    for (const k in g.attributes) attribute(g.attributes[k]);
    attribute(o.instanceMatrix);
    attribute(o.instanceColor);
  });
  texture(scene.environment);
  for (const target of targets()) {
    if (!target || !props.has(target) || !props.get(target).__webglFramebuffer) continue;
    texture(target.texture);
    texture(target.depthTexture);
    const pixels = target.width * target.height;
    if (target.depthBuffer && !target.depthTexture) gpu += pixels * 4;
    // The post-processing chain uses RGBA16F and, for the main pass, depth.
    if (target.samples) gpu += pixels * target.samples * (target.depthBuffer ? 12 : 8);
  }
  return { gpu, geometry, heap: performance.memory?.usedJSHeapSize };
}
