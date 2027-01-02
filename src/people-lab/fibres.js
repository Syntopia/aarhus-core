import { DataTexture, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter } from 'three';

// One tile for the entire crowd. Work down a comb, bending neighbouring
// fibres together. The channels describe fine strands, larger clumps,
// lengths at the tips, and the sparse outside edge of a loose lock.
let atlas;
export function fibres(){
  if(atlas)return atlas;
  const w=256,h=128;
  const map=new Uint8ClampedArray(w*h*4);
  let seed=8735;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const a=Float32Array.from({length:w},rand);
  function band(x,n){
    const i=Math.floor(x),t=x-i;
    return a[i&(n-1)]*(1-t)+a[(i+1)&(n-1)]*t;
  }
  for(let y=0;y<h;y++){
    const t=y/(h-1), turn=Math.sin(6*t), sway=Math.sin(t*9.2+1);
    for(let i=0;i<w;i++){
      const x=i+5*turn*band(i/32,8)+3*sway*band(i/16,16);
      const clump=band(x/16,16), lock=band(x/4,64);
      const f=band(x+1.6*lock*Math.sin(t*13+x*.09817477),w);
      const strand=band(x+12+turn*3,256);
      const length=.72+.27*lock+.15*clump+.098*(f-.5);
      const k=(i+y*w)*4;
      map[k]=12+f*214+strand*35;
      map[k+1]=clump*142+lock*113;
      map[k+2]=128+4800*(length-t);
      map[k+3]=255*(.55*lock+.79*f+.46*strand-.42);
    }
  }
  // Lengths only vary in the last third of the blue channel. Reuse
  // the solid region for whiskers. Strokes taper and lean to either
  // side of the direction set by the jaw and upper lip in the shader.
  for(let i=0;i<w*64;i++)map[i*4+2]=72+rand()*65;
  for(let i=0;i<2850;i++){
    const x=rand()*w,y=rand()*64,dx=rand()*3.8-1.9,dy=2+rand()*7;
    const value=(rand()-.48)*299;
    for(let k=0;k<8;k++){
      const t=k*.125,u=x+dx*t,v=(y+t*dy)%64;
      const row=Math.floor(v)*w, col=Math.floor(u);
      const part=u-Math.floor(u),strength=value*(1-.78*t);
      map[(row+(col&255))*4+2]+=strength*(1-part);
      map[(row+((col+1)&255))*4+2]+=strength*part;
    }
  }
  for(let i=0;i<w*16;i++)map[(i+w*64)*4+2]=map[i*4+2];
  atlas=new DataTexture(new Uint8Array(map.buffer),w,h);
  atlas.wrapS=RepeatWrapping;
  atlas.minFilter=LinearMipmapLinearFilter;
  atlas.magFilter=LinearFilter;
  atlas.generateMipmaps=true;
  atlas.needsUpdate=true;
  return atlas;
}

// The opaque surface and the ribbons use the same material. Width comes
// from the geometry, the ragged edge and taper from the comb. Keep the
// direction of reflection attached to the lock as the head moves.
export const locksFragment=`
    bool tied=vMapUv.y<0.;
    bool combed=vMapUv.y>=2.;
    bool framing=vMapUv.y>=4.;
    bool parted=combed&&locks<-1.5&&portrait.y<.5;
    float t=framing?vMapUv.y-4.:combed?vMapUv.y-2.:abs(vMapUv.y);
    float u=fract(vMapUv.x);
    bool loose=vMapUv.x>=12.;
    bool thin=vMapUv.x>=32.;
    // The halves meet at the back. Vary the sampling phase across
    // the seam so neighbouring highlights don't form a mirrored V.
    bool reverse=combed&&!loose&&!framing&&t>1.;
    if(reverse)t-=1.;
    float part=loose?floor(vMapUv.x)-12.:0.;
    float wave=.021*sin(10.2*t+u*5.2)+.012*sin(18.*t-u*5.);
    if(combed)wave+=.029*sin(19.3*t+.57*features+part*1.41+4.*u);
    // Vary the flow gradually across a section. Keep the offset
    // smaller than the strand spacing to avoid folding the comb.
    float s;
    if(loose){
      s=.24*u+.1279*part+.57*wave+.012*cos(7.*t+3.*part);
    }else if(framing){
      s=.58*u+.57*wave+.018*sin(12.*t+features+3.*u);
    }else{
      s=3.12*u+.042*sin(9.*u+features*.87+5.*t)+.38*wave;
      if(combed)s+=.045*sin(t*16.+u*12.+features)*smoothstep(.2,.8,t);
      if(reverse)s+=.57+.041*sin(t*7.+features);
      if(locks>1.5)s+=.021*cos(49.*u+12.*t)+.029*sin(33.*t-16.*u);
    }
    vec4 hair=texture2D(combMap,vec2(s,t));
    // Stagger the broad highlights across the part. Keep the fine
    // strands running along the lock as its neighbours change direction.
    float clump=.46*s+.17+.21*wave;
    if(parted)clump+=.048*sin(8.*t+features+5.*s)+.026*hair.g;
    vec4 broad=texture2D(combMap,vec2(clump,t*.85));
    vec4 fine=texture2D(combMap,vec2(s*1.52-.071*wave,t));
    if(t<.68)hair.b=fine.b=1.;
    float aa=fwidth(u);
    if(thin){
      float drift=u+.053*sin(14.*t+part)+.08*cos(4.5*t+part*.53);
      float a=abs(drift-.49-.24*sin(t*6.6+part));
      float b=abs(drift-.58+.18*cos(t*7.9-part));
      float c=abs(drift-.34-.12*sin(t*9.3+part*1.23));
      float width=clamp(aa*.68,.005,.102);
      float distance=min(a,min(b+.32*width,c+.47*width));
      coverage=(1.-smoothstep(.0,width,distance))*smoothstep(.0,.11,t)*(1.-smoothstep(.61,.97,t));
      coverage*=.67*smoothstep(.016,.14,min(u,1.-u));
    }else if(framing){
      float d=abs(u-.5+.06*sin(t*12.+features)+wave);
      float root=smoothstep(.02,.23,t);
      float fringe=.57*hair.a+.43*fine.a+.37*hair.g-.37;
      coverage=smoothstep(.17,.61,.8+.73*fringe-1.46*d-.57*(1.-root)-.16*smoothstep(.58,.93,t));
      coverage*=hair.b;
    }else if(loose){
      float d=abs(u-.5+wave+.046*sin(t*10.+part));
      float shrink=.16*smoothstep(.54,1.,t)+.21*(1.-smoothstep(.02,.21,t));
      coverage=smoothstep(.31,.67,hair.a*.62+fine.a*.42+broad.g*.19+.16-d*1.53-shrink)*hair.b;
      // Stagger the tips and turn them back into the cut. Mask the
      // physical edge even for the brightest cluster in the tile.
      coverage*=1.-smoothstep(.76,.994,t+.143*(fine.a-.34));
      coverage*=smoothstep(.017,.168,min(u,1.-u));
    }else{
      float length=mix(hair.b,fine.b,.28);
      float edge=u+.087*(hair.a-.54)+.028*(fine.a-.5)+wave;
      coverage=smoothstep(.052,.147,edge)*smoothstep(.06,.68,length);
    }
    if(combed && locks == -1. && t>.68){
      // Break up the ends of the long sections, using the same two
      // levels of strand grouping as the highlights above them.
      float tip=.774+.241*broad.g+.13*fine.a;
      coverage*=1.-smoothstep(tip-.075,tip+.107,t);
    }
    if(combed&&(framing||loose)){
      float noise=.58*hair.a+.29*fine.a+.37*broad.g;
      if(framing)coverage*=1.-smoothstep(.85,1.,t+.21*(hair.g-.44));
      coverage*=smoothstep(.47,.97,t*3.+noise*.54);
      if(!thin)coverage*=smoothstep(.15,.43,noise);
    }
    if(tied)coverage*=smoothstep(.171,.277,t+.084*(hair.a-.54)+.049*(broad.g-.54));
    float fade=0.;
    if(combed&&!loose&&locks<-.5&&(locks<-1.5||portrait.y<.5)){
      // Break up the ends of the shorter cuts at the ears and nape.
      float taper=smoothstep(.53,1.,u);
      float tip=t+.23*(hair.g-.5)+.19*(fine.a-.5);
      coverage*=1.-smoothstep(.76-.17*taper,1.03-.11*taper,tip);
    }
    if(locks<-1.5&&portrait.y<.5&&!loose){
      float nape=parted?smoothstep(.46,.93,u):0.;
      fade=smoothstep(.57-.21*nape,.89-.1*nape,t+.14*(hair.g-.5)+.07*(fine.a-.5));
      if(tied)fade=max(fade,max(1.-smoothstep(.14,.37,t),1.-smoothstep(.05,.46,u)));
      else fade=max(fade,1.-smoothstep(.047,.288,u+.027*sin(t*24.+features)));
      coverage*=1.-smoothstep(.52,.98,fade+.63*(hair.a-.5));
    }
    if(locks>1.5&&!loose){
      float crown=smoothstep(.04,.31,min(u,1.-u))*smoothstep(.107,.52,t)*(1.-smoothstep(.73,1.,t));
      fade=1.-crown;
      coverage*=smoothstep(.48,.91,crown+.46*hair.a+.46*fine.a-.08);
    }
    vec3 n=normalize(vNormal);
    vec3 tangent=dFdy(vViewPosition)*dFdx(u)-dFdx(vViewPosition)*dFdy(u);
    if(combed)tangent=vColor.rgb;
    tangent-=n*dot(n,tangent);
    tangent*=inversesqrt(max(1.e-20,dot(tangent,tangent)));
    if(coverage<(thin?.14:.25))discard;
    vec3 eye=normalize(vViewPosition);
    #if NUM_DIR_LIGHTS > 0
      vec3 key=directionalLights[0].direction;
    #else
      vec3 key=mat3(viewMatrix)*vec3(-.44,.65,.76);
    #endif
    vec3 halfway=normalize(key+eye);
    float root=smoothstep(.0,.27,t+.18*(hair.g-.5));
    if(combed){
      // Several fine crown layers stop at the ear. Match their roots
      // to the longer surface underneath, independent of tip taper.
      float growth=(part==5.||part==10.||part==11.)?.46:part==1.?.72:1.;
      root=smoothstep(.016,.35,t*growth+.12*(broad.g-.47)+.081*(hair.g-.44));
    }
    if(locks<-1.5)root=parted?.24+.76*root:.37+.63*root;
    float axis=abs(dot(tangent,halfway));
    float shift=.19*(hair.g-.5)+.28*(broad.g-.5);
    if(parted)shift+=.31*(broad.a-.5);
    float a=axis+shift-.08;
    float b=axis-.34+shift;
    float silky=exp(-54.*a*a);
    float soft=exp(-29.*b*b);
    float facing=abs(dot(n,halfway));
    float light=smoothstep(.0,.91,abs(dot(n,key)));
    float outside=smoothstep(-.46,.27,dot(n,eye));
    vec3 tint=mix(vec3(.82,.61,.53),vec3(1.,.984,.94),root);
    float yarn;
    if(combed){
      yarn=clamp(.26+.61*hair.r+.63*fine.r+.23*(hair.g-.44)+.17*fine.g,.45,1.43);
      if(parted)yarn=mix(yarn,.74+.34*hair.g,.22);
      if(thin)yarn*=.93;
      float exposure=mix(.14,.96,root)*(.28+1.23*broad.g);
      float dye=mix(.27,.91,clamp(length(vColor.rgb),0.,1.));
      if(!loose)dye*=1.-.37*smoothstep(.47,1.,t);
      if(framing)dye*=.74+.44*hair.g;
      float diffuse=dye*exposure*yarn*yarn*mix(.32,1.,outside);
      if(!loose&&!framing)diffuse*=.58+.79*broad.r;
      vec3 strandDye=mix(hairDye,vec3(dot(hairDye,vec3(.39,.46,.15))),.15);
      float honey=smoothstep(.054,.46,hairDye.r-.28*hairDye.g);
      strandDye*=1.-.37*honey;
      strandDye*=vec3(1.,.959,.86);
      float streak=smoothstep(.36,.89,.41*hair.r+.39*fine.r+.21*broad.a);
      diffuseColor.rgb=strandDye*tint*diffuse+.0028*yarn;
      diffuseColor.rgb+=root*streak*(.011+.107*honey)*vec3(1.,.74,.44)*yarn;
      diffuseColor.rgb+=vec3(.073,.057,.044)*silky*fine.a*.36*root;
    }else{
      yarn=clamp(.85*hair.r+.59*hair.g+.4*broad.g+.33*fine.r-.07,.26,1.66);
      yarn=mix(.68,yarn,.49+.48*root);
      yarn=mix(yarn,.65+.44*hair.r+.23*fine.r,.28);
      if(tied)yarn*=.84+.22*broad.g+.24*(fine.r-.5);
      yarn*=.97+.052*sin(31.*u+2.*sin(t*12.+u*17.));
      if(thin)yarn*=.93;
      float tone=yarn*yarn*(.125+.53*root)*(.56+.73*broad.g);
      tone*=loose?.73+.27*outside:.18+.88*outside;
      diffuseColor.rgb=vColor.rgb*tint*tone+.0024*yarn;
    }
    vec3 roots=hairDye*(.17+.28*hair.r);
    if(locks>1.5){
      float grey=smoothstep(.18,.84,portrait.x+.084*cos(features));
      diffuseColor.rgb+=grey*vec3(.121,.129,.135)*(.44*hair.r+.62*fine.r+.53*hair.a);
      // Short pale locks need the same cool base as the clipped
      // hair below them, even as the highlight moves over a tip.
      vec3 silver=hairDye*(.2+.22*hair.r)+vec3(.11,.119,.124)*(.58+.67*fine.r);
      if(loose)diffuseColor.rgb*=.72+.14*grey+.12*fine.r;
      diffuseColor.rgb=mix(diffuseColor.rgb,silver,grey*(loose?.81:.61));
      roots=mix(roots,silver,grey);
      if(locks>2.5){
        diffuseColor.rgb+=vec3(.014,.009,.006)*(.5+hair.r);
        roots+=vec3(.011,.007,.005);
      }
    }
    if(tied)diffuseColor.rgb+=vec3(.08,.063,.046)*broad.g*hair.g*yarn*root;
    if(thin)diffuseColor.rgb+=vec3(.063,.048,.036)*(.68-.55*coverage);
    sheen=(silky+.52*soft)*(.2+.8*light)*(.21+.79*facing)*(.147+.61*root)*yarn;
    sheen*=loose?.7+.3*outside:outside;
    if(combed)sheen*=.32+.98*fine.r;
    if(parted)sheen*=.31+.93*broad.g;
    diffuseColor.rgb=mix(diffuseColor.rgb,roots,fade);
    sheen*=1.-fade;
    if(locks>1.5)sheen*=.42;
`;
