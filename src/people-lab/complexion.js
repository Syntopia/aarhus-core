import * as T from 'three';
import { fibres, locksFragment } from './fibres.js';
import { cuts } from './cuts.js';
import { skinDetail } from './skin.js';
import { proportions } from './identity.js';

// One shared 256 KiB detail map, in the central 128 × 128 region of the
// 320-unit portrait UV layout. Each crease has a soft ridge on one side.
let relief;
function lines(){
  if(relief)return relief;
  const n=256, ink=new Float32Array(n*n);
  let seed=517;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function stroke(x,y,dx,dy,bow,w,depth){
    const len=Math.hypot(dx,dy), b=4*w, pad=b+Math.abs(bow)+.5;
    const minX=Math.max(0,Math.floor((64+x+Math.min(0,dx)-pad)*2));
    const maxX=Math.min(n-1,(64+x+Math.max(0,dx)+pad)*2);
    const minY=Math.max(0,Math.floor((y-40+Math.min(0,dy)-pad)*2));
    const maxY=Math.min(n-1,(y-40+Math.max(0,dy)+pad)*2);
    for(let i=minX;i<=maxX;i++)for(let j=minY;j<=maxY;j++){
      const X=i*.5-64-x,Y=j*.5+40-y,t=(X*dx+Y*dy)/(len*len);
      if(t<0||t>1)continue;
      const d=(Y*dx-X*dy)/len-bow*4*t*(1-t)+.21*Math.sin(t*len*.62);
      if(Math.abs(d)>b)continue;
      // Put the lit edge on the same anatomical side of each cheek.
      const a=d/w*(dy>8?Math.sign(x):Math.sign(dx));
      ink[i+j*n]+=Math.sin(Math.PI*t)*depth*(.55*Math.exp(-((a-1.42)**2)) - Math.exp(-a*a));
    }
  }
  stroke(-30,56,48,1.2,1.2,.46,40);
  stroke(-25,61,55,-1,1.7,.67,51);
  stroke(-34,63,33,3,.4,.52,36);
  stroke(-16,66,47,-2,.42,.6,46);
  stroke(-21,70,37,-.6,-.64,.52,36);
  for(const s of [-1,1]){
    stroke(2*s,70+s,3*s,13,-1.25*s,.74,79);
    stroke(6*s,72,1*s,10,-.44*s,.44,48);
    stroke(8*s,93,15*s,8,1.9*s,.72,55);
    stroke(9*s,94,29*s,-1,5.1*s,1.8,61);
    stroke(12*s,98,25*s,-1,5*s,.65,46);
    for(let k=0;k<4;k++)stroke(32*s,90+k,16*s,(k-1.35)*5,.5,.68,54);
    stroke(10*s,111,14*s,23,-3.3*s,1.84,54);
    stroke(8*s,108,14*s,26,-2.87*s,.69,31);
    stroke(16*s,121,7*s,17,-1.16*s,.44,41);
    stroke(18*s,133,11*s,9,1.5*s,.65,39);
    stroke(6*s,101,17*s,6,1.63*s,.72,28);
    stroke(29*s,97,18*s,14,1.4*s,.66,43);
    stroke(23*s,112,13*s,13,-1.1*s,.48,37);
    stroke(13*s,133,-4*s,12,.46*s,.71,47);
    stroke(26*s,123,8*s,11,-1.5*s,.5,37);
    stroke(20*s,140,11*s,-2,1.3*s,.76,32);
    stroke(13*s,113,15*s,24,-3.7*s,.73,23);
    stroke(15*s,127,3*s,15,-.91*s,1.1,50);
    stroke(17*s,131,5*s,14,-.96*s,.54,31);
    stroke(20*s,101,17*s,-1,1.7*s,.56,36);
    stroke(31*s,97,13*s,6,.83*s,.47,53);
    stroke(10*s,80,23*s,-1.7,-2.14*s,.56,37);
    for(let i=0;i<5;i++)stroke((3+i*2.7)*s,120,.5*s,5,.36,.33,43);
  }
  // Random skin depressions share the crease channel. Keep the hair
  // sequence independent so this does not change any hairstyle.
  const hairSeed=seed;
  for(let k=0;k<4300;k++){
    const i=2+Math.floor(rand()*250)+(2+Math.floor(rand()*250))*n;
    const depth=rand()*41;
    ink[i]-=depth;
    ink[i+n]+=depth*.45;
    if(k<580){ink[i-1]-=depth*.51;ink[i-n]-=depth*.47;}
  }
  seed=hairSeed;
  // The other channels hold combed fibres, wispy tips and a curl pattern.
  const bytes=new Uint8Array(n*n*4), strand=Array.from({length:n},()=>rand());
  const noise=x=>{
    const i=Math.floor(x), t=x-i;
    return strand[i&255]*(1-t)+strand[(i+1)&255]*t;
  };
  const byte=v=>Math.max(0,Math.min(255,v));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=x+y*n, u=y/n;
    const a=x+1.6*Math.sin(x*.17+u*5)+.57*Math.cos(u*14-x*.26);
    const streak=noise(a), lock=noise(a*.28);
    const len=.82+.083*streak+.09*lock+.032*noise(a*.085);
    const curl=Math.sin(x*.38+3*Math.cos(y*.34+noise(x*.13)*2)+noise(x*.081)*6)+
      Math.sin(y*.49+3*Math.sin(x*.42+noise(y*.2)*2));
    bytes[4*i]=byte(128+ink[i]+(rand()-.5)*12);
    bytes[4*i+1]=byte(27+streak*136+lock*86+rand()*22);
    bytes[4*i+2]=byte(128+(len-u)*4500);
    bytes[4*i+3]=byte(83+curl*60+rand()*65);
  }
  // Blue stores strand lengths, all solid until row 202. Reuse its first
  // 192 rows for skin grain, freckles and a comb of eyebrow hairs. No
  // additional map on the crowd material. Leave a guard band for mipmaps.
  for(let i=0;i<256*192;i++)bytes[4*i+2]=i<32768?118+rand()*104:0;
  function dab(x,y,r,amount){
    const ix=Math.floor(x),iy=Math.floor(y),radius=Math.ceil(r);
    for(let j=iy-radius;j<=iy+radius;j++)for(let i=ix-radius;i<=ix+radius;i++){
      const v=1-((x-i)**2+(y-j)**2)/(r*r);
      if(v<=0)continue;
      const k=4*((i&255)+j*n)+2;
      bytes[k]=byte(bytes[k]+v*v*amount);
    }
  }
  for(let i=0;i<620;i++){
    const x=rand()*n,y=5+rand()*118,r=.94+1.6*rand()**3;
    dab(x+.21,y+.37,r*1.73,-27);
    dab(x,y,r,-63-rand()*111);
  }
  // Stroke along the arch. Split the two brows horizontally, grow the
  // inner hairs upwards and sweep the outer ones towards the temples.
  for(const start of [0,128])for(let i=0;i<164;i++){
    const t=rand(), x=11+t*99, y=164+(rand()+rand()-1)*(17-9*t);
    const slope=Math.min(1,t*2.7), length=5+rand()*8;
    for(let j=0;j<=11;j++){
      const u=j/11;
      dab(start+x+length*u*(.33+.94*slope),y-(1-slope)*12*u-9*u*(1-u),1.3-.45*u,93-45*u);
    }
  }
  relief=new T.DataTexture(bytes,n,n);
  relief.wrapS=T.RepeatWrapping;
  relief.generateMipmaps=true;
  relief.minFilter=T.LinearMipmapLinearFilter;relief.magFilter=T.LinearFilter;
  relief.needsUpdate=true;
  return relief;
}

// Recolour the existing scalp without tinting the forehead. Generated hair
// uses dedicated UV ranges for each construction, still in the head draw.
const fragment=`
  vec2 p=vec2(vMapUv.x-.5,1.-vMapUv.y)*320.;
  float x=abs(p.x);
  float old=portrait.x;
  float coverage=1.;
  float skinMask=0.;
  float specularMask=0.;
  float sheen=0.;
  float relief=0.;
  vec3 baseColour=diffuseColor.rgb;
  #include <color_fragment>
  if(vMapUv.x>=11.){
    ${locksFragment}
  }else if(vMapUv.x>=10.){
    float side=abs(vMapUv.x-10.5);
    float back=smoothstep(.44,.9,vColor.r);
    float gap=abs(fract(side*8.6+.01)-.5);
    float tooth=1.-smoothstep(.3,.43,vMapUv.y+side*.36+.077*pow(2.*gap,6.));
    float light=back*(1.-smoothstep(.1,.32,side));
    vec3 inside=mix(vec3(.023,.004,.005),vec3(.084,.014,.017),smoothstep(.56,1.,vMapUv.y));
    diffuseColor.rgb=mix(inside,vec3(.49,.413,.363),tooth*light);
    specularMask=.2;
  }else if(vMapUv.x>=7.){
    float t=vMapUv.y;
    float u=fract(vMapUv.x)+.036*sin(t*7.);
    float streak=texture2D(ageLines,vec2(.068*u,.27*t)).g;
    coverage=smoothstep(.15,.55,streak+.88*t-.83*abs(u-.5))*
      smoothstep(.15,.67,t+.5*(streak-.51))*(1.-smoothstep(.59,.98,t));
    if(coverage<.01)discard;
    diffuseColor.rgb=vColor.rgb*(.161+streak*1.06);
  }else if(vMapUv.x>=6.){
    float u=fract(vMapUv.x), t=vMapUv.y;
    float band=u+.006*sin(23.*u+4.*t)+.018*t*t;
    float fan=texture2D(ageLines,vec2(band*.43,.24)).g;
    coverage=smoothstep(.17,.61,fan+.25-.67*t)*smoothstep(.0,.38,u)
      *(1.-smoothstep(.77,1.,u));
    if(coverage<.01)discard;
    diffuseColor.rgb=vColor.rgb*(.86+.73*fan);
    specularMask=.2;
  }else if(vMapUv.x>=5.){
    // Each tuft samples a different bend in the shared curl pattern.
    float x=fract(vMapUv.x), y=vMapUv.y;
    vec4 curl=texture2D(ageLines,vec2(.093*x+.038*sin(12.*y+3.*x),y));
    float silk=.41+.32*curl.g+.68*curl.a;
    diffuseColor.rgb=vColor.rgb*silk*silk+.002*silk;
    sheen=.34*curl.g*curl.a;
  }else if(vMapUv.x>1.){
    vec2 st=vec2((vMapUv.x-1.01)*(2./.98)+.13*features,vMapUv.y);
    vec4 fibre=texture2D(ageLines,st);
    float curly=step(.5,locks)*(1.-step(1.5,locks));
    if(st.y<.78)fibre.b=1.;
    // Break up the cap where short curls meet the close crop.
    if(curly>.5&&st.y>.59){
      float end=.76+.23*(fibre.a-.5)+.16*(fibre.g-.5);
      if(st.y>end)discard;
    }else if(fibre.b<.48)discard;
    vec4 tuft=texture2D(ageLines,st*.5+.013*fibre.a);
    float wave=.41*fibre.a+.72*tuft.a;
    float band=mix(.21+.21*tuft.g+1.03*wave,.52+.47*fibre.a,smoothstep(.56,.83,st.y));
    sheen=.21*wave*wave;
    diffuseColor.rgb=vColor.rgb*band*band;
  }else{
    if(!gl_FrontFacing)discard;
    // The head atlas bakes a warmer, darker neck and a strong shadow
    // under the jaw. Ease it towards the exposed limbs' linear skin
    // swatch before lighting. Leave the eye and mouth islands alone.
    vec3 skin=vec3(.81,.46,.32)*.72*vColor.rgb; // skinDye × neutral fabric
    float throat=smoothstep(138.,170.,p.y)*(1.-smoothstep(220.,231.,p.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,skin,.68*throat);
    vec3 foundation=diffuseColor.rgb;
    vec2 uv=(p+vec2(64.,-40.))/128.;
    if(abs(uv.x-.5)<.5&&abs(uv.y-.5)<.5){
      vec4 fine=vec4(.5,.5,0.,0.);
      if(closeUp)fine=texture2D(facialDetail,uv);
      skinMask=smoothstep(.0,.08,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
      vec2 linesUV=uv;
      linesUV.y+=.011*sin(.17*p.x+features)*sin(.14*p.y)+.013*sin(features*1.72);
      linesUV.x+=.007*sin(.24*p.y+features)+.018*sin(features*.93)*uv.x;
      float fold=texture2D(ageLines,linesUV).r-.502;
      float maturity=smoothstep(.0,.86,old);
      float variation=.84+.18*sin(2.4*features+.12*p.x+.049*p.y);
      float reliefGain=.19+(1.44+.025*portrait.y)*maturity*variation;
      diffuseColor.rgb*=clamp(1.+fold*skinMask*reliefGain,.21,1.55);
      float bags=(x-20.)/12.;
      float sack=exp(-bags*bags-pow(abs((p.y-98.)*.27),2.));
      diffuseColor.rgb*=1.-sack*(.059+old*.165);
      // Subtle variations at three scales. Keep pores in the face UVs
      // so they remain attached when the head turns.
      float grain=texture2D(ageLines,vec2(uv.x*1.92+features,fract(uv.y*2.13)*.463+.015)).b-.65;
      float pores=texture2D(ageLines,vec2(uv.x*2.63,.036+uv.y*.42)).b-.65;
      vec2 pat=vec2(uv.x+.31*features,.277+.0068*(p.y-104.)+.033*sin(features));
      float fleck=texture2D(ageLines,vec2(pat.x,clamp(pat.y,.019,.476))).b;
      float cheek=exp(-pow(abs((x-30.)*.057),2.)-pow(abs((p.y-106.)*.08),2.));
      float warmth=cheek+.68*exp(-.008*x*x-.018*(p.y-106.)*(p.y-106.));
      diffuseColor.rgb*=vec3(.94,1.,1.053)+warmth*vec3(.076,-.023,-.031);
      diffuseColor.rgb*=1.+skinMask*((fine.r-.5)*(.55+warmth*.12+.28*old)+(.32+.14*old)*grain+.22*pores);
      float freckles=(1.-smoothstep(.053,.49,fleck))*(.33+.28*sin(features)+.26*old);
      float sunspots=freckles*(.13+.56*old+.76*warmth);
      diffuseColor.rgb*=1.-min(.83,sunspots)*skinMask*vec3(.69,.86,.92);
      // A soft cheek plane behind the nasolabial crease and a highlight
      // along the lower lid. Both stay on the face during speech.
      float line=x-10.-.43*(p.y-110.)-1.6*sin(.147*(p.y-110.));
      float plane=exp(-.0041*pow(abs(p.y-119.),2.));
      float furrow=exp(-.31*line*line)-.47*exp(-.1*(line-3.)*(line-3.));
      diffuseColor.rgb*=1.-(.071+.236*maturity)*furrow*plane;
      diffuseColor.rgb*=1.+(.05+.21*maturity)*exp(-.16*pow(abs(p.y-98.+2.5*bags*bags),2.)-bags*bags);
      // The eyelid rim, crease and tapered brow follow the original UVs.
      float e=(x-21.)*.084;
      float lids=1.-smoothstep(.77,1.05,abs(e));
      float lidY=86.82+4.55*e*e;
      float rim=exp(-.66*pow(abs(p.y-lidY),2.))*lids;
      float creaseY=lidY-2.85-.92*orbital.z-.49*sign(p.x)*orbital.y;
      float crease=exp(-.69*pow(abs(p.y-creaseY),2.))*lids;
      diffuseColor.rgb*=1.-.385*rim-(.29+.17*old)*crease;
      float foldEdge=exp(-.71*pow(abs(p.y-lidY+1.62),2.))*lids;
      diffuseColor.rgb*=1.+.129*foldEdge;
      float outer=max(0.,x-26.);
      float browY=78.54+.03*portrait.y+
        (.006+.012*orbital.x+.005*portrait.y)*(x-23.)*(x-23.)+
        (.17+.14*orbital.x)*outer;
      browY-=1.36*expression.x+.98*sign(p.x)*orbital.y+.046*expression.y*(x-21.);
      // Keep the fine strokes over the brow already in the soft face map.
      if(portrait.y>.5&&portrait.w<2.)browY=mix(browY,78.9+.012*(x-22.)*(x-22.),.58);
      float by=p.y-browY;
      float browWidth=max(.44,(1.03+.16*sin(features)+.29*orbital.w-.24*portrait.y)
        *(1.06-.34*smoothstep(20.,36.,x)));
      float brow=exp(-pow(abs(by*.333/browWidth),2.))*
        smoothstep(5.,11.,x)*(1.-smoothstep(25.,38.,x));
      vec2 browUV=vec2(12.+3.71*(x-8.)+step(0.,p.x)*128.,164.+by*4.32/browWidth);
      // Narrow tails previously sampled freckles or strand lengths on
      // either side of the brow strip, drawing another arch above the eye.
      browUV.y=clamp(browUV.y,134.,186.);
      float hairs=texture2D(ageLines,browUV/256.).b;
      float density=.28+.106*(1.-portrait.y)+.15*(1.-smoothstep(.04,.63,hairDye.r));
      diffuseColor.rgb*=1.-brow*(density+.08*grain+.11*orbital.w);
      diffuseColor.rgb*=1.-smoothstep(5.,10.,x)*(1.-smoothstep(33.,39.,x))*
        (1.-smoothstep(3.2,5.6,abs(by)))*(.66*hairs+.15*fine.b);
      float shadow=exp(-pow(abs((p.y-84.)*.16),2.)-.78*e*e);
      diffuseColor.rgb*=vec3(1.)-shadow*vec3(.08,.14,.15);
      float lash=texture2D(ageLines,vec2(.068*x-.021*p.y,p.y*.008)).g;
      float lashes=exp(-.34*pow(abs(p.y-94.56+3.1*e*e),2.))*lids;
      diffuseColor.rgb*=1.-(.033+.035*lash)*lashes-.31*rim*(1.-rim);
      float orbital=exp(-pow(abs((p.y-84.)*.2),2.)-.6*e*e);
      diffuseColor.rgb*=1.-(.15-.081*portrait.y)*orbital;
      float lower=exp(-pow(abs((p.y-95.6+3.1*e*e)*.67),2.))*lids;
      diffuseColor.rgb*=1.-lower*vec3(.092,.161,.182);
      float tear=exp(-2.2*pow(abs(p.y-95.1+3.*e*e),2.))*lids;
      diffuseColor.rgb+=vec3(.034,.019,.016)*tear;
      float nose=exp(-.073*x*x-.047*pow(abs(p.y-106.),2.));
      float ridge=exp(-.15*x*x-.004*pow(abs(p.y-96.),2.));
      diffuseColor.rgb+=vec3(.023,.016,.013)*(.88*nose+.36*ridge+cheek*.32)*(1.+grain*.73);
      relief=skinMask*(fine.r-.5);
      float forehead=exp(-.0014*x*x-.007*(p.y-66.)*(p.y-66.));
      sheen=(.058+.129*nose+.081*ridge+.066*forehead+.132*cheek)
        *(.37+fine.r+.83*pores+1.24*grain+.76*fold);
      float jaw=exp(-pow(abs((p.y-139.1-.018*x*x)*.28),2.)-.008*x*x);
      diffuseColor.rgb*=1.-.31*jaw;
      float noseWing=exp(-.15*(x-6.5)*(x-6.5)-.14*pow(abs(p.y-110.),2.));
      float sideNose=exp(-.19*(x-4.9)*(x-4.9)-.022*pow(abs(p.y-98.),2.));
      diffuseColor.rgb*=1.-.26*noseWing-.112*sideNose;
      float nostril=exp(-.51*(x-5.3)*(x-5.3)-.74*(p.y-113.)*(p.y-113.));
      diffuseColor.rgb*=1.-nostril*(.6-.42*portrait.y);
      float dimple=exp(-.069*pow(abs(x-14.),2.)-.18*pow(abs(p.y-129.),2.));
      diffuseColor.rgb*=1.-.31*dimple;
      diffuseColor.rgb*=1.-old*old*(.22*dimple+.071*cheek+.072*sack);
      // Occlusion at the temples and below the zygomatic arch.
      float hollow=exp(-pow(abs((x-36.)*.066),2.)-.009*pow(abs(p.y-117.),2.));
      float temple=smoothstep(29.,53.,x)*(1.-smoothstep(81.,111.,p.y));
      diffuseColor.rgb*=1.-(.09+.11*old)*hollow-.27*temple;
      if(stubble>.5&&p.y>82.){
        // Use the short hairs from the comb, following the slope of the
        // cheeks. Keep derivatives continuous over the repeating rows.
        float side=smoothstep(14.,42.,x);
        float angle=mix(-.83,.47+.14*side,smoothstep(124.,131.,p.y+.15*x));
        float u=p.x+angle*(p.y-124.)*sign(p.x)+features;
        vec2 st=vec2(u*.021,.035*p.y+.19*features);
        vec2 wrap=vec2(st.x,.0625+.25*fract(4.*st.y));
        vec4 comb=textureGrad(combMap,wrap,dFdx(st),dFdy(st));
        float strand=comb.b;
        float shortHair=texture2D(combMap,vec2(.017*p.y+.011*p.x,.26+.0034*p.x)).b;
        float growth=.58*strand+.42*shortHair+.4*pores+.51*grain;
        float fuzz=5.1*(comb.g-.5)+10.*(growth-.42)+3.*grain;
        float edge=p.y+max(0.,x-16.)*(.46+.085*sin(features))+.61*fuzz;
        float hem=5.*sin(features*1.82)+5.*sin(.142*x+.58*features);
        float bottom=smoothstep(118.,144.,edge+hem);
        float space=abs(p.y-129.)+.03*x*x;
        bottom*=smoothstep(6.2,12.4,space+.19*fuzz);
        float temple=smoothstep(44.,59.,x+.64*fuzz)*smoothstep(82.,100.,p.y);
        bottom=max(bottom,temple)*(1.-smoothstep(57.,64.,x+.47*fuzz))*
          (1.-smoothstep(148.,166.,p.y+side*7.+.32*fuzz));
        float upper=p.y-(.013+.006*cos(features))*x*x+.35*fuzz;
        float lip=smoothstep(114.9,120.4,upper)*(1.-smoothstep(123.,127.8,upper))
          *(.79+.21*smoothstep(.22,2.4,x))*(1.-smoothstep(12.,20.,x+1.6*sin(features)));
        float patchiness=clamp(.61+.15*comb.g+.57*strand+.24*shortHair,.45,1.31);
        float density=max(lip,stubble==3.?.13*bottom:bottom)*patchiness;
        float grey=smoothstep(.26,.93,old+.1*sin(features)+.15*side);
        float silver=smoothstep(.52-.23*grey,.93-.24*grey,growth)*grey;
        vec3 dye=.17*hairDye+.007;
        vec3 fibre=mix(dye,vec3(.31,.292,.269),silver);
        fibre*=.32+1.24*growth;
        float amount=stubble==1.?.144+.34*shortHair:.28+.65*growth+.08*comb.r;
        if(stubble==4.)amount=.17+.53*growth;
        if(stubble==3.)amount=mix(amount,.78+.19*growth,lip);
        diffuseColor.rgb=mix(diffuseColor.rgb,fibre,min(.96,density*amount));
        diffuseColor.rgb*=1.+density*((fine.g-.5)*1.31+1.21*(growth-.41)+.42*(strand-.41));
        diffuseColor.rgb+=density*fine.a*vec3(.472,.445,.425)*grey;
      }
      // The UV seam is shared by the two lips. Taper the top border
      // towards the corners, keeping a soft double peak and a fuller,
      // paler lower lip. Avoid painting a sharp bow over the philtrum.
      float seamY=129.46+.47*exp(-.2*x*x)-.32*exp(-.095*(x-6.)*(x-6.))+.019*x;
      float v=p.y-seamY+.37*(1.-portrait.y);
      float h=4.68+1.48*expression.z+.23*expression.w-.91*(1.-portrait.y)-.68*old;
      float upper=h+.89*exp(-.12*(x-4.8)*(x-4.8))-.14*x;
      float depth=abs(v)/max(1.7,mix(upper,h+.18,smoothstep(-.4,.4,v)));
      float contour=depth+pow(x*(.065-.003*portrait.y),2.52);
      float lips=1.-smoothstep(.67,1.19,contour);
      float seam=exp(-1.88*v*v)*(1.-smoothstep(12.,16.,x));
      float softness=smoothstep(-.61,.87,v);
      vec3 dye=mix(vec3(.378,.126,.118),vec3(.48,.169,.153),softness);
      float sat=.74+.12*sin(features)-.08*old;
      vec3 lipDye=dye*vColor.rgb*(1.+grain*.61+.1*expression.z);
      diffuseColor.rgb=mix(diffuseColor.rgb,lipDye,lips*sat*(.42+.58*portrait.y));
      float chin=smoothstep(.86,1.54,contour)*exp(-.053*(p.y-134.)*(p.y-134.)-.0045*x*x);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.36,.25)*vColor.rgb,chin*.57*portrait.y);
      diffuseColor.rgb*=1.-seam*.56;
      if(portrait.y<.5){
        float cleft=exp(-.22*x*x-.047*pow(abs(p.y-120.),2.));
        diffuseColor.rgb*=1.-.16*cleft-.23*chin-.16*jaw;
        float underNose=exp(-.016*x*x-.19*pow(abs(p.y-114.+.027*x*x),2.));
        diffuseColor.rgb*=1.-.21*underNose;
        float edge=exp(-.71*(x-9.)*(x-9.)-.05*pow(abs(p.y-111.),2.));
        diffuseColor.rgb*=1.-.12*dimple-.09*sideNose-.18*edge;
        float crease=exp(-.083*pow(abs(p.y-101.+1.8*bags*bags),2.)-.76*bags*bags);
        diffuseColor.rgb*=1.-(.08+.17*old)*crease;
        diffuseColor.rgb*=1.-.11*rim+.061*ridge;
        diffuseColor.rgb*=1.+.04*cheek;
      }
      if(portrait.y>.5){
        float cheekbone=exp(-.009*pow(abs(x-32.),2.)-.022*pow(abs(p.y-110.),2.));
        diffuseColor.rgb*=vec3(1.)+cheekbone*vec3(.044,-.035,-.028);
        diffuseColor.rgb*=1.-.046*hollow+.064*ridge;
        diffuseColor.rgb*=1.-.1*rim-.02*lashes-.063*lower;
      }
      float glossy=exp(-.86*(v-1.64)*(v-1.64))*lips*(.37+.82*portrait.y);
      float creases=texture2D(ageLines,vec2(.047*p.x+.016*sin(x+v*.45),.23)).g;
      diffuseColor.rgb+=vec3(.073,.053,.041)*glossy*(.17+1.07*grain+.95*creases);
      sheen+=.11*glossy;
      diffuseColor.rgb*=1.+.022*cheek-.04*old;
      diffuseColor.rgb*=1.-.067*seam;
      // Feather the whole treatment, including the tint and temple
      // shading, where the facial detail rectangle ends.
      diffuseColor.rgb=mix(foundation,diffuseColor.rgb,skinMask);
    }
    // Continue the fine grain and faint creases down the neck.
    if(p.y>154.&&p.y<231.){
      vec2 uv=(p+vec2(64.,-147.))/128.;
      float g=closeUp?texture2D(facialDetail,uv).r-.5:texture2D(ageLines,uv).a*.16-.08;
      float ring=cos(p.y*.77+.002*x*x+.2*g);
      float muscle=x+1.04*(p.y-174.)-46.;
      float curve=exp(-.009*muscle*muscle)-.81*exp(-.018*(muscle-7.)*(muscle-7.));
      // Keep pores and creases down to the collar. The lowest ring
      // meets bareSkin in the wardrobe shader on an open neckline.
      float base=smoothstep(184.,201.,p.y)*throat;
      diffuseColor.rgb=mix(diffuseColor.rgb,skin*.91,base);
      float detail=.13*curve+.064*old*ring+.71*g;
      diffuseColor.rgb*=1.+detail*smoothstep(154.,170.,p.y)*throat*(1.-.55*base);
    }
    // All four heads share a small UV island for the eyes. Draw the
    // limbal ring, radial fibres and the softbox reflected in each cornea.
    vec2 pupil=(p-vec2(-75.82,298.51))*vec2(1.,.96);
    vec2 socket=pupil;
    // The left and right globes share UVs. A small inward turn gives
    // both irises a common focus, independent of the skin swatch.
    float eyeSide=sign(vColor.r-.8);
    pupil+=vec2(.57*eyeSide,-.57+.26*sin(features)+.127*portrait.y)-gaze;
    float radius=length(pupil);
    if(radius<17.){
      specularMask=1.-smoothstep(12.,17.,radius);
      float aa=clamp(.69*fwidth(radius),.43,1.27);
      float size=4.62+.23*portrait.y+.15*orbital.z;
      float iris=1.-smoothstep(size-aa,size+aa,radius);
      float angle=atan(pupil.y,pupil.x)*.15915;
      vec4 spoke=texture2D(ageLines,vec2(angle,.26+.031*radius));
      float radial=spoke.g+.28*(spoke.a-.5);
      float limbus=smoothstep(size-1.42,size,radius);
      float centre=1.-smoothstep(2.5,4.3,radius);
      vec3 colour=eyeDye*(.088+.51*radial+.044*pupil.y);
      colour=mix(colour,vec3(.075,.067,.053),.18);
      colour+=vec3(.04,.023,.009)*centre*(.53+radial);
      colour*=1.-.67*limbus;
      float disk=2.27+.19*cos(features);
      colour=mix(vec3(.004,.003,.003),colour,smoothstep(disk-aa,disk+aa,radius));
      // Keep the shadows under the lids and the warm inner corner
      // anchored to the socket as the gaze changes.
      float lid=socket.y+3.42+.59*orbital.z-.032*socket.x*socket.x;
      float shade=(.196+.804*smoothstep(-.53,5.76,lid))*
        (1.-.4*smoothstep(2.94,6.14,socket.y+.017*socket.x*socket.x));
      float corners=smoothstep(3.4,11.86,abs(socket.x));
      float duct=smoothstep(8.7,12.,-socket.x*eyeSide);
      vec3 white=mix(vec3(.37,.349,.32),vec3(.182,.111,.085),corners);
      white=mix(white,vec3(.245,.069,.056),duct);
      diffuseColor.rgb=mix(white,colour,iris)*shade;
      // Reflections fall off over the limbus. Let the actual light
      // received by the eye control the glint, including at night.
      vec2 glint=pupil-vec2(-1.76,-1.22);
      float primary=exp(-1.74*dot(glint,glint));
      vec2 small=pupil-vec2(2.47,-.87);
      float secondary=exp(-3.31*dot(small,small));
      float sky=exp(-.108*dot(glint,glint));
      diffuseColor.rgb+=vec3(.87,.93,1.)*(.024*sky+.85*primary+.126*secondary);
    }
    float hairline=44.+smoothstep(12.,73.,x)*55.+smoothstep(82.,113.,x)*34.;
    if(portrait.z>.5){
      // Cover both hair and sideburns on the four face atlases, fading
      // towards the eyebrows and leaving the ear islands untouched.
      hairline=54.+smoothstep(17.,62.,x)*41.+smoothstep(87.,130.,x)*51.;
      float temples=smoothstep(43.,58.,x)*(1.-smoothstep(66.,72.,x));
      // The scalp mask must include the last row of hair behind the
      // ear, where the atlas turns sharply towards the nape.
      hairline+=temples*19.+16.*smoothstep(85.,114.,x);
    }else if(locks>=0.){
      hairline=52.+smoothstep(17.,63.,x)*39.+smoothstep(67.,113.,x)*44.;
      if(portrait.y<.5)hairline+=(3.7+1.9*sin(features)-3.*old)*(1.-smoothstep(32.,58.,x));
    }
    bool tied=locks==0.&&portrait.y>.5&&portrait.z<.5;
    if(tied){
      // Follow the swept hairline of the female base, from the peak to
      // the temples. The old crop mask covered much of the forehead.
      float loose=texture2D(ageLines,vec2(.036*p.x+.01*p.y,.44)).g;
      hairline=43.6+9.*smoothstep(8.,39.,x)+37.*smoothstep(38.,65.,x)
        +30.*smoothstep(74.,118.,x)+2.4*sin(.134*p.x+features)+5.*(loose-.5);
      // Curve round the ear island (roughly x 74–91 at y 102).
      hairline+=10.*smoothstep(54.,72.,x)*(1.-smoothstep(79.,93.,x));
      float nape=smoothstep(95.,138.,x);
      hairline+=nape*(7.5+3.5*sin(x*.37)+4.*(loose-.5));
      // Cover the baked blond roots without painting a pale strip on
      // the forehead, ear or nape. Retain the local skin shading.
      float edge=1.-smoothstep(-2.,6.,p.y-hairline);
      diffuseColor.rgb=mix(diffuseColor.rgb,min(diffuseColor.rgb,skin*.79)*.53+skin*.19,edge);
    }else if(locks==0.&&portrait.z<.5){
      hairline+=3.+3.7*sin(x*.13)+9.*(texture2D(ageLines,vMapUv*3.).g-.5);
    }
    if(locks<-.5){
      // Feather the roots into the temples with individually staggered hairs.
      float sweep=smoothstep(3.,39.,x);
      vec2 uv=vec2((x+.41*p.y+.008*x*x)*.024,.32+p.y*.021);
      float jitter=texture2D(ageLines,uv).g;
      hairline=47.+sweep*15.3+smoothstep(42.,82.,x)*35.+smoothstep(82.,113.,x)*29.
        +7.82*(jitter-.48)+1.2*sin(x*.32)-old*4.;
      // The soft atlas has pale hair over the temples. Carry the selected
      // shade down to the edge of those roots, stopping above the ears.
      if(portrait.y<.5){
        // Bring the roots down to the forehead under the swept volume.
        // Keep some recession at the corners, independently of the part.
        float front=1.-smoothstep(12.,44.,x);
        float temple=smoothstep(18.,42.,x)*(1.-smoothstep(43.,64.,x));
        hairline+=(10.+1.8*sin(features))*front+(5.-2.*old)*temple;
      }
      hairline+=(5.+portrait.y*9.)*smoothstep(27.,48.,x)*(1.-smoothstep(55.,81.,x));
    }
    // Feather the clipped nape and temples. The original crop includes
    // a dark sideburn below this line, even for silver-haired people.
    float noise=texture2D(ageLines,vMapUv*4.).g-.5;
    float taper=0.;
    if(portrait.y<.5&&portrait.z<.5){
      float nape=smoothstep(83.,119.,x);
      float side=smoothstep(41.,55.,x)*(1.-smoothstep(61.,70.,x));
      taper=max(nape,side);
      hairline+=side*14.-nape*(4.+2.*sin(.17*x+features));
      // Reduce the baked stubble under a lighter dye, keeping the
      // underlying neck shadows through the end of the fade.
      if(portrait.w>2.){
        float neck=nape*smoothstep(104.,126.,p.y)*(1.-smoothstep(127.,147.,p.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,skin*vec3(.62,.54,.48),neck*.41);
      }
      if(portrait.w>2.&&stubble<3.5){
        float sideburnMask=smoothstep(42.,53.,x)*(1.-smoothstep(62.,70.,x))*
          smoothstep(80.,97.,p.y)*(1.-smoothstep(111.,127.,p.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,skin*(.79+.2*noise),sideburnMask*.85);
      }
    }
    float hair;
    if(portrait.z>.5){
      // A shaved scalp also has to cover the baked sideburns on the
      // dark crop texture. Feather them into the skin before the ear.
      float sideburn=smoothstep(43.,54.,x)*(1.-smoothstep(62.,72.,x));
      hair=1.-smoothstep(-6.,21.,p.y-hairline+noise*2.);
      // Leave the beard intact below the temple. Its natural sideburn
      // starts higher than the one painted into the crop texture.
      if(stubble>3.5)hair*=1.-smoothstep(88.,118.,p.y+noise*5.)*(1.-smoothstep(53.,69.,x));
      else hair=max(hair,sideburn*(1.-smoothstep(120.,140.,p.y)));
    }else{
      float blur=5.+taper*8.;
      hair=1.-smoothstep(-blur,blur,p.y-hairline+(2.+6.*taper)*noise);
    }
    if(hair>0.){
      float luma=dot(baseColour,vec3(.3,.55,.15));
      float textureLight=clamp(sqrt(luma)*portrait.w,.38,1.12);
      if(locks<-.5)textureLight=clamp(textureLight*.24,.13,.26);
      float comb=mix(p.x-.15*p.y,p.y+.28*x+.002*x*x,smoothstep(12.,56.,x));
      // Short and tied cuts have different comb directions at the temples.
      if(locks<-.5)comb=mix(comb,x*.83+.23*p.y,smoothstep(55.,90.,x));
      comb+=1.46*sin(x*.14+p.y*.19);
      vec4 strand=texture2D(ageLines,vec2(comb*.019+.009*sin(.31*comb+p.y*.23),x*.006));
      textureLight*=.17+1.21*strand.g+.56*strand.a;
      textureLight*=.86+.31*texture2D(ageLines,vMapUv*3.).g;
      float crown=1.-smoothstep(0.,84.,x);
      vec3 scalp=skin*(1.01+.12*crown+.085*(strand.a-.5));
      vec3 dye=mix(hairDye*textureLight+.007*strand.g,scalp,portrait.z);
      if(portrait.z>.5){
        float nape=smoothstep(83.,145.,x)*smoothstep(80.,160.,p.y);
        float dots=texture2D(ageLines,vMapUv*5.2).b;
        // Match the warmer forehead of the fair atlas. Keep the
        // skin grain at the transition instead of a polished rim.
        float front=1.-smoothstep(15.,58.,x);
        if(portrait.w<2.)dye*=1.+.09*front;
        dye*=1.+.22*(dots-.63)-.05*nape;
        hair*=1.-.7*nape*smoothstep(127.,174.,p.y);
        skinMask=max(skinMask,hair*.82);
      }

      if(tied){
        float pull=p.y+.48*x-.004*x*x+1.3*sin(.27*x+.13*p.y)+.18*features*p.x;
        float swept=texture2D(ageLines,vec2(.007*pull+.026*sin(.04*x),.38)).g;
        float fine=texture2D(ageLines,vec2(.032*pull+.011*sin(x*.32),x*.009)).g;
        float roots=smoothstep(hairline-14.,hairline+1.,p.y);
        float depth=clamp(luma*2.83,.21,1.8);
        dye=hairDye*(.095+depth*.63)*(.15+fine*1.35)*(.85-.44*roots)+.026*swept*swept*fine;
        hair*=1.-.19*roots;
      }else if(locks==0.&&portrait.z<.5)dye*=.49+.12*strand.a;
      if(locks>.5){
        float crew=step(2.5,locks);
        float side=smoothstep(36.,93.,x);
        float blend=smoothstep(hairline-43.,hairline,p.y);
        float angle=.71*sin(.12*p.x+.27*features)+1.2*sin(.19*p.y+.07*x);
        vec2 heading=vec2(p.x-(.31-.03*side)*p.y+angle,p.y);
        vec4 cut=texture2D(combMap,heading*vec2(.0091,.007));
        vec4 shortHair=texture2D(ageLines,vec2(.013*p.x,.0071*p.y));
        float grain=texture2D(ageLines,vec2(x*.016,.0032*p.y)).b;
        float fuzz=.12+.41*cut.r+.42*shortHair.a+.74*grain;
        float crop=.39+.46*cut.g+.54*cut.r+.16*shortHair.a;
        float shade=mix(crop,fuzz,.48+.4*crew+.12*side);
        bool curly=locks<1.5;
        bool fade=locks==1.25;
        if(curly)shade=.88*fuzz+.32*shortHair.a;
        vec3 root=vec3(.39,.221,.142)*vColor.rgb;
        // Let some skin show through a short cut. Keep it close in
        // value to the overlying hair, even with very dark dye.
        float scalp=blend*(.026+.084*side)+crew*.032;
        // Fade the lower sides into stubble without moving the hairline.
        if(fade){
          float low=smoothstep(35.,69.,x)*smoothstep(hairline-62.,hairline,p.y+5.*(grain-.5));
          scalp+=.37*low;
          shade=mix(shade,.74+.33*grain,low);
        }
        scalp*=.55+.45*smoothstep(.017,.19,hairDye.r);
        dye=mix(hairDye*(.27+.11*(1.-side))*shade*shade,root,scalp);
        if(curly)dye*=1.+.27*(1.-blend);
        float salt=smoothstep(.22,.79,old+.073*cos(features)+.14*side);
        // The curls already carry their age tint. Avoid a second,
        // much lighter band where the tapered sides show through.
        if(curly&&portrait.y<.5)salt*=.16*blend;
        dye+=vec3(.132,.137,.14)*salt*(.35+.44*shortHair.a+.41*cut.r+.33*grain);
        hair*=1.-.33*blend*(1.-shortHair.a);
      }
      if(portrait.z<.5&&locks>=0.&&locks<.5&&!tied){
        float silver=smoothstep(.24,.91,old)*(.4+.6*smoothstep(12.,44.,x));
        float wisp=texture2D(ageLines,vec2(.034*comb+.021*sin(.46*p.y+.32*x),p.y*.019)).g;
        dye*=.62+.72*wisp;
        dye+=vec3(.33,.325,.316)*silver*smoothstep(.42,.93,wisp);
      }
      if(locks<-.5){
        float root=smoothstep(hairline-16.,hairline,p.y);
        dye*=.73+.71*strand.g;
        if(portrait.y>.5){
          dye*=.78+.22*smoothstep(.04,.31,hairDye.r);
          // The pixie exposes a strip of closely cut hair above the ear.
          if(locks<-1.5)dye+=hairDye*.115*smoothstep(36.,61.,x);
        }
        else{
          float fade=smoothstep(hairline-43.,hairline,p.y);
          // Short growth follows the fall behind the ears. Stagger
          // adjacent groups rather than crossing two straight combs.
          float drift=.014*(strand.a-.5)+.013*sin(.19*p.y+features);
          vec2 uv=vec2(p.x*.015+.007*p.y+.025*sin(p.y*.067)+drift,p.y*.007);
          vec3 clip=hairDye*(.13+.39*texture2D(combMap,uv).r);
          clip*=.69+.67*texture2D(combMap,uv*.68+.21).g;
          clip=mix(clip,dye,.28);
          dye=mix(clip,diffuseColor.rgb,.26*fade);
          hair*=1.-.6*smoothstep(hairline-17.,hairline+3.,p.y+5.*(strand.a-.5))*smoothstep(41.,91.,x);
        }
        hair*=1.-(portrait.y>.5?.28:.12)*root*(1.-smoothstep(25.,40.,x));
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,dye,hair);
      if(portrait.z<.5){skinMask*=1.-hair;specularMask=max(specularMask,hair);}
    }
  }
`;
export function complexion(mat){
  const orbital=new T.Vector4();
  const features={value:0}, glance=new T.Vector2(), detail={value:null}, close={value:false};
  const expression=new T.Vector4(), tone=new T.Vector4(), dye=new T.Color(), eye=new T.Color(), locks={value:0}, stubble={value:0};
  mat.side=T.DoubleSide;
  mat.alphaToCoverage=true;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.combMap={value:fibres()};
    shader.uniforms.expression={value:expression};
    shader.uniforms.orbital={value:orbital};
    shader.uniforms.features=features;
    shader.uniforms.gaze={value:glance};
    shader.uniforms.facialDetail=detail;
    shader.uniforms.closeUp=close;
    shader.uniforms.ageLines={value:lines()};
    shader.uniforms.locks=locks;
    shader.uniforms.stubble=stubble;
    shader.uniforms.portrait={value:tone};
    shader.uniforms.eyeDye={value:eye};
    shader.uniforms.hairDye={value:dye};
    shader.vertexShader=shader.vertexShader.replace('#include <skinnormal_vertex>',`#include <skinnormal_vertex>
      #ifdef USE_SKINNING
        if(uv.x>=11.&&uv.y>=2.){
          vec3 along=normalMatrix*mat3(skinMatrix)*color;
          vColor.xyz=along*(length(color)/max(1.e-7,length(along)));
        }
      #endif`);
    shader.fragmentShader='uniform sampler2D combMap;uniform vec4 expression, orbital;uniform float features;uniform vec2 gaze;uniform bool closeUp;uniform sampler2D facialDetail;uniform float stubble;uniform float locks;uniform sampler2D ageLines;uniform vec4 portrait;uniform vec3 hairDye;uniform vec3 eyeDye;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',fragment)
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        if((vMapUv.x>=11.||vMapUv.x>=5.&&vMapUv.x<6.)&&!gl_FrontFacing)normal=-normal;`)
      .replace('#include <opaque_fragment>',`
        if(vMapUv.x>=11.) {
          outgoingLight=totalDiffuse*(.92+.48*sheen)+totalSpecular*(.12+1.55*sheen);
        }else if(vMapUv.x>=10.) {
          outgoingLight=totalDiffuse+totalSpecular*.2;
        }else if(vMapUv.x>1.) {
          outgoingLight=totalDiffuse*.91+totalSpecular*.18+totalEmissiveRadiance;
          outgoingLight+=(totalDiffuse*.31+totalSpecular*1.52)*sheen;
        }
        // The ear and jaw folds lie outside the central skin patch.
        // Fade into the scalp treatment without double-counting it.
        if(vMapUv.x<1.){
          float side=smoothstep(48.,70.,x)*smoothstep(62.,80.,p.y)*(1.-smoothstep(151.,178.,p.y));
          specularMask=max(specularMask,side);
        }
        outgoingLight-=specularMask*totalSpecular*.78*(1.-skinMask);
        if(x>104.&&p.y>220.&&vMapUv.x<1.)outgoingLight*=.085;
        if(vMapUv.x<1.&&p.y>=154.&&p.y<220.){
          float fade=smoothstep(154.,180.,p.y);
          outgoingLight-=totalSpecular*.69*fade*(1.-specularMask)*(1.-skinMask);
        }
        if(skinMask>0. && !closeUp){
          // A slight warm return at grazing angles. Modulate by the
          // lighting already received, including shadows and time of day.
          float edge=1.-abs(dot(normal,normalize(vViewPosition)));
          float wrap=skinMask*edge*(2.-edge);
          // The stock Fresnel term gives a white stripe on the narrow
          // bridge of a nose when a hard light hits the side of the face.
          // Keep the broad glint, roll off its peak at grazing incidence.
          vec3 shine=totalSpecular*(.68+1.62*sheen);
          vec3 soft=shine/(1.+shine*21.);
          #if NUM_DIR_LIGHTS > 0
            // A broad skin sheen that follows the key. Scale by the
            // received light so occluded faces and night stay dark.
            vec3 h=normalize(directionalLights[0].direction+normalize(vViewPosition));
            float oil=pow(max(0.,dot(normal,h)),22.);
            float lit=clamp(totalDiffuse.g/max(.018,diffuseColor.g),0.,1.4);
            soft+=vec3(.31,.28,.25)*lit*oil*max(0.,sheen);
          #endif
          outgoingLight+=skinMask*(soft-totalSpecular)
            +totalDiffuse*wrap*vec3(.12,.078,.062);
        }
        if(skinMask>0. && closeUp){
          // Wrap the key softly past the terminator. Keep the warm diffuse
          // return separate from the moving glint on the nose and cheeks.
          vec3 l=normalize(mat3(viewMatrix)*vec3(-3.2,4.6,4.9));
          vec3 h=normalize(l+normalize(vViewPosition));
          float grazing=1.-abs(dot(normal,l));
          // Skin oil catches the light on the ridges around pores. Keep the
          // diffuse return on the smooth normal for a softer transition.
          vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);
          vec3 tx=cross(b,normal),ty=cross(normal,a);
          float area=dot(a,tx);
          vec3 slope=tx*dFdx(relief)+ty*dFdy(relief);
          vec3 micro=normalize(normal-.00041*slope*sign(area)/max(abs(area),1.e-10));
          float oil=pow(max(0.,dot(micro,h)),36.);
          outgoingLight+=skinMask*(diffuseColor.rgb*vec3(.12,.071,.053)*grazing*grazing
            +vec3(.96,.84,.72)*oil*sheen);
        }
        #include <opaque_fragment>
        gl_FragColor.a=coverage;
      `);
  };
  return (o,portrait=false)=>{
    expression.set(o.brow||0,o.tilt||0,o.lips||0,o.mouth||0);
    features.value=5*(o.asymmetry||0)+3*(o.brow||0);
    glance.set(4.2*(o.gaze||0),0);
    close.value=portrait;
    if(portrait)detail.value=skinDetail();
    const d=proportions(o);
    orbital.set(d.arch,d.browBias,o.lids,.76*o.brow+.47*o.jaw-.37*o.lids);
    tone.set(d.old,d.f,o.hairstyle==='bald'?1:0,o.finish==='fair'||o.finish==='flax'?1.68:4.7);
    locks.value=({crop:o.hairstyle==='crew'?3:2,curls:o.hairstyle==='fade'?1.25:1,bob:-1,long:-1,sweep:-2})[cuts[o.hairstyle][1]]??0;
    stubble.value=o.finish==='beard'?4:d.f?0:({shadow:1,trim:2,moustache:3})[o.facialHair]??0;
    dye.copy(d.hair);
    eye.set(o.iris);
    return glance;
  };
}
