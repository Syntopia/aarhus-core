// Packs a texture that already lies on the graphics card into a compressed one, a quarter of the size. The card does it itself: a shader
// works out every block of 4 × 4 pixels, and the blocks go from buffer to buffer without passing through ordinary memory.
// seven (BC7): four channels in fine steps, for nearly everything. five (BC5): two channels that have nothing to do with each other, red and green. three (BC3): where a card lacks BC7;
// its colours have so few steps that dark walls turn green and smooth plaster gets blotches. All take 8 bits a pixel instead of 32.
import { Color, RGBAFormat, UnsignedByteType, RepeatWrapping, ClampToEdgeWrapping, MirroredRepeatWrapping,
  NearestFilter, LinearFilter, NearestMipmapNearestFilter, NearestMipmapLinearFilter, LinearMipmapNearestFilter, LinearMipmapLinearFilter } from 'three';
const KINDS = { three: [0x83F3, 0x8C4F], five: [0x8DBD, 0x8DBD], seven: [0x8E8C, 0x8E8D] };
const VERT = '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}';
const FRAG = (kind, deep) => `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;
uniform ${deep ? 'sampler2DArray' : 'sampler2D'} src;uniform float layer,level,srgb;uniform vec2 size;out uvec4 o;
vec3 c[16];float a[16];float g[16];
uint pack565(vec3 v){uvec3 q=uvec3(clamp(v,0.,1.)*vec3(31.,63.,31.)+.5);return q.x<<11|q.y<<5|q.z;}
vec3 open565(uint q){return vec3(float(q>>11),float(q>>5&63u),float(q&31u))/vec3(31.,63.,31.);}
uvec2 colour(){vec3 m=vec3(0.),lo=vec3(1.),hi=vec3(0.);for(int i=0;i<16;i++){m+=c[i];lo=min(lo,c[i]);hi=max(hi,c[i]);}m/=16.;
vec3 A=vec3(0.),B=vec3(0.);for(int i=0;i<16;i++){vec3 d=c[i]-m;A+=d*d;B+=d.xxy*d.yzz;}
vec3 v=A.x>A.y&&A.x>A.z?vec3(A.x,B.x,B.y):A.y>A.z?vec3(B.x,A.y,B.z):vec3(B.y,B.z,A.z);
for(int k=0;k<5;k++){v=vec3(dot(v,vec3(A.x,B.x,B.y)),dot(v,vec3(B.x,A.y,B.z)),dot(v,vec3(B.y,B.z,A.z)));float n=max(abs(v.x),max(abs(v.y),abs(v.z)));v=n>1e-12?v/n:vec3(1.);}
v=normalize(v);float s=9.,t=-9.;for(int i=0;i<16;i++){float d=dot(c[i]-m,v);s=min(s,d);t=max(t,d);}float in1=(t-s)/32.;
uint p=pack565(m+v*(t-in1)),q=pack565(m+v*(s+in1));if(p<q){uint z=p;p=q;q=z;}if(p==q)return uvec2(p|q<<16,0u);
vec3 e=open565(q),d=open565(p)-e;float l=dot(d,d);uint w=0u;for(int i=0;i<16;i++){int k=int(clamp(dot(c[i]-e,d)/l*3.+.5,0.,3.));w|=(k==3?0u:k==0?1u:k==2?2u:3u)<<(2*i);}return uvec2(p|q<<16,w);}
uvec2 single(float x[16]){float s=1.,t=0.;for(int i=0;i<16;i++){s=min(s,x[i]);t=max(t,x[i]);}uint p=uint(t*255.+.5),q=uint(s*255.+.5);uvec2 w=uvec2(p|q<<8,0u);if(p==q)return w;
float e=float(q)/255.,d=float(p-q)/255.;for(int i=0;i<16;i++){int k=int(clamp((x[i]-e)/d*7.+.5,0.,7.));uint j=k==7?0u:k==0?1u:uint(8-k);int at=16+3*i;if(at<32)w.x|=j<<at;if(at>=32)w.y|=j<<(at-32);else if(at>29)w.y|=j>>(32-at);}return w;}
uvec4 W=uvec4(0u);int at=0;void put(uint v,int n){int i=at>>5,s=at&31;W[i]|=v<<s;if(s+n>32)W[i+1]|=v>>(32-s);at+=n;}
// the two ends of the line, seven bits a channel and one more that all four share
uvec4 ends(vec4 e,bool full,out uint p){vec4 v=clamp(e,0.,1.)*255.;uvec4 a=uvec4(clamp(v*.5+.5,0.,127.)),b=uvec4(clamp((v-1.)*.5+.5,0.,127.));vec4 x=vec4(a*2u)-v,y=vec4(b*2u+1u)-v;p=full||dot(y,y)<dot(x,x)?1u:0u;return p==1u?b:a;}
uvec4 fine(){vec4 m=vec4(0.),lo=vec4(1.),hi=vec4(0.),t[16];for(int i=0;i<16;i++){t[i]=vec4(c[i],a[i]);m+=t[i]/16.;lo=min(lo,t[i]);hi=max(hi,t[i]);}vec4 v=hi-lo+1e-5;
for(int k=0;k<6;k++){vec4 n=vec4(0.);for(int i=0;i<16;i++)n+=(t[i]-m)*dot(t[i]-m,v);float l=max(max(abs(n.x),abs(n.y)),max(abs(n.z),abs(n.w)));v=l>1e-12?n/l:v;}v=normalize(v);
float s=9.,e=-9.;for(int i=0;i<16;i++){float d=dot(t[i]-m,v);s=min(s,d);e=max(e,d);}bool full=lo.w>.998;uint p,q;uvec4 A=ends(m+v*s,full,p),B=ends(m+v*e,full,q);
vec4 x=vec4(A*2u+p)/255.,d=vec4(B*2u+q)/255.-x;float l=dot(d,d);uint w[16];for(int i=0;i<16;i++)w[i]=l<1e-9?0u:uint(clamp(dot(t[i]-x,d)/l*15.+.5,0.,15.));
if(w[0]>7u){uvec4 z=A;A=B;B=z;uint y=p;p=q;q=y;for(int i=0;i<16;i++)w[i]=15u-w[i];}
put(64u,7);for(int i=0;i<4;i++){put(A[i],7);put(B[i],7);}put(p,1);put(q,1);for(int i=0;i<16;i++)put(w[i],i==0?3:4);return W;}
void main(){ivec2 b=ivec2(gl_FragCoord.xy)*4;for(int i=0;i<16;i++){vec2 u=(min(vec2(b+ivec2(i&3,i>>2)),size-1.)+.5)/size;vec4 t=textureLod(src,${deep ? 'vec3(u,layer)' : 'u'},level);
if(srgb>.5)t.rgb=mix(t.rgb*12.92,1.055*pow(max(t.rgb,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,t.rgb));c[i]=t.rgb;a[i]=${kind === 'five' ? 't.r' : 't.a'};g[i]=t.g;}
o=${kind === 'three' ? 'uvec4(single(a),colour())' : kind === 'seven' ? 'fine()' : 'uvec4(single(a),single(g))'};}`;

// Every large picture in the scene that is still unpacked, as [texture, kind]. Left out: tables of numbers, whatever is drawn to, and pictures of one channel
export function loose(renderer, scene, also = []) {
  const out = new Map(), take = (t, k) => { if (!t?.isTexture || t.isRenderTargetTexture || t.isDataTexture || t.isData3DTexture || t.isCubeTexture || t.format !== RGBAFormat || t.type !== UnsignedByteType || !(t.image?.width * t.image?.height >= 65536)) return; const has = renderer.properties.get(t); if (!has.__webglTexture || has.squeezed === has.__webglTexture) return; out.set(t, /uNorm|uMask/.test(k) ? 'five' : out.get(t) || 'seven'); };
  const seen = new Set(); scene.traverse(o => { for (const m of [o.material].flat()) if (m && !seen.has(m)) { seen.add(m); for (const k in m) take(m[k], k); const u = renderer.properties.get(m).uniforms; if (u) for (const k in u) if (k !== 'uGoods') take(u[k]?.value, k); } }); for (const t of also) take(t, ''); const big = ([t]) => t.image.width * t.image.height * (t.image.depth || 1); return [...out].sort((a, b) => big(a) - big(b)); /* the largest last: they are taken from the end */
}
export function squeezer(renderer) {
  const gl = renderer.getContext();
  const wrap = { [RepeatWrapping]: gl.REPEAT, [ClampToEdgeWrapping]: gl.CLAMP_TO_EDGE, [MirroredRepeatWrapping]: gl.MIRRORED_REPEAT };
  const filter = { [NearestFilter]: gl.NEAREST, [LinearFilter]: gl.LINEAR,
    [NearestMipmapNearestFilter]: gl.NEAREST_MIPMAP_NEAREST, [NearestMipmapLinearFilter]: gl.NEAREST_MIPMAP_LINEAR,
    [LinearMipmapNearestFilter]: gl.LINEAR_MIPMAP_NEAREST, [LinearMipmapLinearFilter]: gl.LINEAR_MIPMAP_LINEAR };
  let can, aniso, fine, parallel, made;
  // Queue all four encoders during loading. Asking for LINK_STATUS just after linkProgram
  // can hold the first picture of each kind for hundreds of milliseconds.
  function enable() {
    can = ['WEBGL_compressed_texture_s3tc', 'WEBGL_compressed_texture_s3tc_srgb', 'EXT_texture_compression_rgtc'].every(e => gl.getExtension(e));
    aniso = gl.getExtension('EXT_texture_filter_anisotropic')?.TEXTURE_MAX_ANISOTROPY_EXT;
    fine = !!gl.getExtension('EXT_texture_compression_bptc');
    parallel = gl.getExtension('KHR_parallel_shader_compile');
    made = {};
    if (!can) return;
    for (const kind of [fine ? 'seven' : 'three', 'five']) for (const deep of [false, true]) {
      const p = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG(kind, deep)]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(p, shader); gl.deleteShader(shader);
      }
      gl.linkProgram(p);
      made[kind + deep] = { p };
    }
  }
  enable(); renderer.domElement.addEventListener('webglcontextrestored', enable);
  // Work in small steps, one for each picture drawn: call next() until it is done. The value at the end is true if the texture was packed. It stays the same
  // object for three.js; only what lies behind it changes, so it must not be written to afterwards
  return Object.assign(function* squeeze(t, kind, most = 2e6) {
    const has = renderer.properties.get(t), old = has.__webglTexture; if (!can || !old || has.squeezed === old || gl.isContextLost()) return false; if (kind === 'seven' && !fine) kind = 'three';
    const deep = !!t.isDataArrayTexture, T = deep ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, layers = deep ? t.image.depth : 1, W = t.image.width + 3 & ~3, H = t.image.height + 3 & ~3, srgb = t.colorSpace === 'srgb', [plain, tinted] = KINDS[kind], bytes = 16, f = srgb ? tinted : plain, bw = W / 4, form = gl.RGBA_INTEGER;
    let back, clear, alpha, rev; const enter = () => { back = renderer.getRenderTarget(); clear = renderer.getClearColor(new Color()); alpha = renderer.getClearAlpha(); rev = renderer.state.buffers.depth.getReversed(); renderer.resetState(); };
    const leave = () => { gl.bindVertexArray(null); gl.disable(gl.SCISSOR_TEST); renderer.resetState(); renderer.state.buffers.depth.setReversed(rev); renderer.state.buffers.depth.setClear(1); /* resetState forgets it, and then nothing is drawn */ renderer.setClearColor(clear, alpha); renderer.setRenderTarget(back); };
    const encoder = made[kind + deep];
    if (!encoder) return false;
    const { p } = encoder;
    if (!encoder.u) {
      while (parallel && !gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR)) {
        yield;
        if (gl.isContextLost() || made[kind + deep] !== encoder || renderer.properties.get(t).__webglTexture !== old) return false;
      }
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        console.warn('Texture compression unavailable:', gl.getProgramInfoLog(p));
        delete made[kind + deep]; return false;
      }
      encoder.u = Object.fromEntries(['src', 'layer', 'level', 'srgb', 'size'].map(n => [n, gl.getUniformLocation(p, n)]));
    }
    const { u } = encoder;
    // The source is an ordinary RGBA8 texture. Use the same sampler settings as
    // three.js without draining the GPU command queue with getTexParameter.
    const keep = [[gl.TEXTURE_MIN_FILTER, filter[t.minFilter]], [gl.TEXTURE_MAG_FILTER, filter[t.magFilter]],
      [gl.TEXTURE_WRAP_S, wrap[t.wrapS]], [gl.TEXTURE_WRAP_T, wrap[t.wrapT]]];
    const mips = t.minFilter === LinearFilter || t.minFilter === NearestFilter ? 1 : Math.floor(Math.log2(Math.max(W, H))) + 1;
    enter(); gl.activeTexture(gl.TEXTURE0);
    const next = gl.createTexture(), fb = gl.createFramebuffer(), rt = gl.createTexture(), buf = gl.createBuffer(), vao = gl.createVertexArray(), tidy = () => { gl.deleteTexture(rt); gl.deleteFramebuffer(fb); gl.deleteBuffer(buf); gl.deleteVertexArray(vao); };
    gl.bindTexture(gl.TEXTURE_2D, rt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, bw, H / 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt, 0);
    gl.bindTexture(T, next); if (deep) gl.texStorage3D(T, mips, f, W, H, layers); else gl.texStorage2D(T, mips, f, W, H); for (const [k, v] of keep) gl.texParameteri(T, k, v);
    if (aniso && has.__currentAnisotropy > 1) gl.texParameterf(T, aniso, Math.min(has.__currentAnisotropy, renderer.capabilities.getMaxAnisotropy()));
    const strip = Math.max(1, Math.floor(most / (W * 4))); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, bw * Math.min(strip, H / 4) * bytes, gl.STREAM_COPY);
    const ready = () => { gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.useProgram(p); gl.bindVertexArray(vao); gl.uniform1i(u.src, 0); gl.uniform1f(u.srgb, srgb ? 1 : 0); gl.enable(gl.SCISSOR_TEST); }; ready(); let done = 0;
    for (let l = 0; l < layers; l++) for (let m = 0; m < mips; m++) { const w = Math.max(1, W >> m), h = Math.max(1, H >> m), x = Math.ceil(w / 4), y = Math.ceil(h / 4);
      for (let from = 0; from < y; from += strip) { const rows = Math.min(strip, y - from), n = x * rows * bytes, high = Math.min(rows * 4, h - from * 4);
        if (done + w * high > most && done) { leave(); yield; if (gl.isContextLost()) return false; if (has.__webglTexture !== old || renderer.properties.get(t) !== has) { gl.deleteTexture(next); tidy(); return false; } enter(); ready(); done = 0; } done += w * high;
        gl.bindTexture(T, old); gl.viewport(0, 0, x, y); gl.scissor(0, from, x, rows); gl.uniform1f(u.layer, l); gl.uniform1f(u.level, m); gl.uniform2f(u.size, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.readPixels(0, from, x, rows, form, gl.UNSIGNED_INT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, buf); gl.bindTexture(T, next);
        if (deep) gl.compressedTexSubImage3D(T, m, 0, from * 4, l, w, high, 1, f, n, 0); else gl.compressedTexSubImage2D(T, m, 0, from * 4, w, high, f, n, 0); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); } }
    gl.deleteTexture(old); tidy(); has.__webglTexture = has.squeezed = next; leave(); return true;
  }, { can });
}
