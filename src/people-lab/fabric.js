import * as T from 'three';
import { skinTint } from './identity.js';

export const isDress=style=>['dress','sundress','shift','midi'].includes(style);
export const sleeveless=style=>['cami','sundress','tank'].includes(style);
export const lightweight=style=>isDress(style)||sleeveless(style)||style==='tee'||style==='blouse';

// Three fabric panels in one 256 × 512 sheet. The texture holds light and
// shade only. Dyes, contrast panels and ribbing stay editable per garment.
export function fabricUV(panel,s,t){
  return [.5+.48*s,(panel*156+10+136*t)/512];
}

export function textile() {
  const width=256, height=512, pixels=new Uint8Array(width*height*4);
  let seed=812;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const shade=new Float32Array(width*height);
  // UV y increases towards the collar. Pair each crease with a lit lip,
  // taper both ends, and curve the line between its two points of tension.
  function fold(x,y,X,Y,bow,r,depth){
    const dx=X-x,dy=Y-y,len=Math.hypot(dx,dy),pad=Math.abs(bow)+4*r;
    const minX=Math.max(0,Math.floor(Math.min(x,X)-pad)), maxX=Math.min(width-1,Math.max(x,X)+pad);
    const minY=Math.max(0,Math.floor(Math.min(y,Y)-pad)), maxY=Math.min(height-1,Math.max(y,Y)+pad);
    const phase=6*random();
    for(let i=minX;i<=maxX;i++)for(let j=minY;j<=maxY;j++){
      const t=((i-x)*dx+(j-y)*dy)/(len*len);
      if(t<=0||t>=1)continue;
      const weight=4*t*(1-t);
      const h=(((j-y)*dx-(i-x)*dy)/len-bow*weight)/r;
      if(Math.abs(h)>5)continue;
      const a=(h+.16*Math.sin(phase+t*10))/(.5+.5*weight);
      shade[i+j*width]+=depth*weight*weight*(.58*Math.exp(-.68*(a-1.42)**2)-Math.exp(-a*a));
    }
  }
  // Cotton pulls diagonally from the armpits and hangs more freely
  // over the chest. Most of the compression happens just above the hem.
  for(const [x,y,X,Y,b,r,k] of [
    [8,185,118,173,3,2,.52],[11,193,101,178,-3,1.3,.33],
    [54,178,215,183,-3,2.1,.54],[125,182,236,198,-2,1.3,.3],
    [145,188,237,204,3,3.8,.22],[193,174,235,192,1,1.55,.48],
    [79,191,219,196,2,4.2,.12],[7,221,111,186,3,3.2,.22],
    [21,251,91,201,4,4,.2],[31,267,125,214,3,2.8,.125],
    [49,256,84,184,-6,5,.13],[174,191,214,258,1,5,.21],
    [126,210,226,250,6,3,.18],[172,217,243,243,1,1.6,.24],
    [56,246,93,298,-3,3,.105],[161,297,190,251,-2,3.5,.12],
    // Flattened fronts and deeper folds at the back and sides of the knee.
    [9,381,107,387,1,1.3,.46],[54,385,189,376,-.8,1.5,.33],
    [155,381,249,374,1.1,1.35,.49],[147,387,243,391,-1,1,.55],
    [13,389,118,393,-.6,1.15,.42],[32,395,93,400,-.5,1.4,.31],
    [124,403,246,394,1,2.2,.36],[191,403,249,399,-.6,1,.38],
    [8,431,114,421,-1,1.4,.47],[48,427,168,432,1,1,.38],
    [11,436,151,430,-1.2,1.2,.46],[156,428,247,435,-.8,1.5,.36],
    [37,340,185,332,-1,1.55,.67],[107,341,253,334,-.7,1.35,.62],
    [6,333,91,342,.6,1.25,.58],[82,345,239,342,-1.4,1.6,.51],
    [18,346,146,350,1.2,1.6,.36],[154,350,234,345,1,1,.46]
  ])fold(x,y,X,Y,b,r,k);
  for(const s of [-1,1])for(let i=0;i<10;i++){
    const x=128+s*(53+random()*62), y=177+random()*82;
    fold(x,y,x-s*(14+random()*41),y-random()*12,s*1.1,1.1+random(),.07+random()*.15);
    const u=128+s*(14+i*10);
    fold(u,12,u+random()*12-6,146,random()*7-3,3+random()*3,.1+random()*.14);
  }
  // Radiating tension at the side seams. Retain the yarn and print
  // sequence, which is also used by the rest of the wardrobe.
  const yarnSeed=seed;
  for(const [x,y,X,Y,b,r,k] of [
    [52,184,199,230,-3,3.8,.26],[51,178,204,217,-5.7,2.4,.29],
    [110,183,216,206,-3.3,1.87,.34],[27,224,104,197,-1.2,2.4,.23],
    [92,234,43,261,1.2,2.2,.15],[237,248,168,224,1.32,2.6,.19]
  ])fold(x,y,X,Y,b,r,k);
  seed=yarnSeed;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=x+y*width, u=Math.abs(x-128)/122;
    let c=1+shade[i]+(random()-.5)*.09+.024*Math.sin((x+y*2)*2.1);
    if(y<468){
      const t=y%156;
      c-=(y>=312?.09:.19)*Math.pow(u,4);
      if(y<156&&t<21)c+=.115*Math.sin(x*1.6)-.12;
      if(y<156&&(t===21||t===23))c-=.26;
      if(y>=312){
        c+=.085*Math.cos(u*2.7)*Math.sin(t*.09)+.034*Math.cos(x*.17+y*.022);
        c+=.053*Math.sin(x*2.35-y*1.6)+.033*Math.sin(y*1.1+Math.sin(x*.15));
        if(u>.925&&u<.95)c-=.08;
      }
    }else if(y>471){
      const rib=Math.sin(x*1.22+.25*Math.sin(.31*y));
      c+=.16*rib-.08*rib*rib+.06*Math.cos(y*2.7+x*.61);
    }
    const v=Math.max(32,Math.min(255,Math.round(c*184)));
    // A tile of interlocking stitches shares the green channel with
    // the other channels' lower-frequency panels and motifs.
    const j=y;
    const thread=Math.cos(Math.PI*.5*x+1.24*Math.sin(y*Math.PI*.5));
    const yarn=Math.min(255,Math.max(0,128+thread*41+Math.cos(Math.PI*(x+y)) * 29+(random()-.5)*157));
    const dx=(x+Math.floor(j/11)%2*10)%20-10, dy=(j%11-5)*1.8;
    const circle=dx*dx+dy*dy<7?255:0;
    let flower=0;
    if(y<312){
      const X=(x+Math.floor(j/15)%2*14)%28-14, Y=(j%15-7)*1.82;
      if(X*X+Y*Y<110){
        const r=Math.hypot(X,Y), a=Math.atan2(Y,X)+Math.floor(x/34);
        if(r<6.2+2.7*Math.cos(a*5)&&r>1.8)flower=255;
      }
    }else{
      // Worn denim around the knees, with a bias weave.
      flower=255*Math.max(0,1-u*u)*(.36+.24*Math.sin(x*2.7-y*1.6)+.23*Math.cos((j-389)*.13)+.29*random()+.21*shade[i]);
    }
    pixels.set([v,yarn,circle,Math.min(255,flower)],i*4);
  }
  const map=new T.DataTexture(pixels,width,height);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}

// One linear dye for the generated limbs, hands and open necklines.
const skinShade=.69;
export function skinDye(o){
  return skinTint(o).multiply(new T.Color(.81,.46,.32));
}

// Keep creases and nail detail from the body atlas, with its average
// palm colour divided out. Fade it in over the first 4 cm of each hand.
export function hands(mat,rig){
  const palm=rig.gender==='female'?new T.Color(.68,.38,.27):new T.Color(.61,.32,.21);
  mat.onBeforeCompile=shader=>{
    shader.uniforms.palmGain={value:new T.Vector3(1/palm.r,1/palm.g,1/palm.b)};
    shader.uniforms.wristPlane={value:rig.wristPlane};
    const varying='varying float handDetail;\n';
    shader.vertexShader=varying+'uniform vec4 wristPlane;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      handDetail=smoothstep(.15,4.,dot(vec4(abs(position.x),position.yz,1.),wristPlane));
    `);
    shader.fragmentShader=varying+'uniform vec3 palmGain;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.rgb=${skinShade}*mix(vec3(1.),diffuseColor.rgb*palmGain,handDetail);
    `);
  };
}

// U in [1,2) identifies printed fabric, [4,5) below the zipper tab
// marks denim, and [5,6) gives the Light shoe its own local coordinates.
// Keep one sampler and one draw for the entire outfit, including bare limbs.
export function wardrobe(mat){
  const patternOffset=new T.Vector4();
  const skin=new T.Color(), style=new T.Vector4(), knit={value:false};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.knit=knit;
    shader.uniforms.bareSkin={value:skin};
    shader.uniforms.outfit={value:style};
    const varying='varying vec3 tailorPos;\n';
    shader.uniforms.patternOffset={value:patternOffset};
    shader.vertexShader='uniform vec4 patternOffset;\n'+varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n tailorPos=position+patternOffset.xyz;');
    shader.fragmentShader=varying+'uniform vec4 patternOffset;uniform bool knit;uniform vec3 bareSkin;uniform vec4 outfit;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec4 weave=texture2D(map,vMapUv);
        // Keep the print registered while changing the placement of
        // folds with the wearer's cut. Never move a UV across a panel.
        float piece=floor(vMapUv.x);
        float panel=vMapUv.y*512.;
        float fold=weave.r;
        if(piece==5.)fold=.76;
        if(piece==1. && panel>166. && panel<303.){
          vec2 uv=fract(vMapUv);
          float seed=patternOffset.w;
          if(seed<0.)uv.x=1.-uv.x;
          uv.y+=.013*sin(uv.x*6.+seed*5.)*sin((panel-166.)*.023);
          fold=texture2D(map,uv).r;
          fold*=1.-.2*smoothstep(.35,.92,outfit.z);
        }
        diffuseColor.rgb*=fold;
      `).replace('#include <color_fragment>',`
        #include <color_fragment>
        // A continuous bind-space weave across collar, shoulder and sleeve.
        // Match stitch sizes even where the garment's printed UVs stretch.
        vec2 cm=vec2(tailorPos.x+.47*tailorPos.z,tailorPos.y+.21*tailorPos.z);
        // Bias the weave over each shoulder so the columns follow the sleeve.
        float side=smoothstep(7.,23.,abs(tailorPos.x));
        vec2 yarn=vec2(tailorPos.x-.19*sign(tailorPos.x)*side*(tailorPos.y-146.)+.08*tailorPos.z,
          tailorPos.y+.28*abs(tailorPos.x)-.27*tailorPos.z);
        float thread=texture2D(map,yarn*vec2(.043,.0215)).g-.5;
        float lint=texture2D(map,cm*vec2(.034,.017)).g-.5;
        float cloth=piece==4.||piece==1.||vMapUv.y<.92?1.:0.;
        float fibre=max(.19,1.+thread*.51+lint*.38);
        if(knit && cloth>.5){
          // Interlocking loops. Fade before a course is narrower than a pixel.
          vec2 stitch=yarn*vec2(2.81,3.55);
          vec2 fw=fwidth(stitch);
          float weight=1.-smoothstep(.19,.57,max(fw.x,fw.y));
          float loop=cos(6.283*stitch.y+2.6*abs(fract(stitch.x)-.5)+.46*lint);
          fibre*=1.+weight*(.155*loop+.168*cos(6.283*stitch.x+.31*thread));
        }
        if(piece==0. && abs(panel-472.064)<.08){
          // Bare arms and legs use a fixed UV swatch. Vary skin in
          // bind space, independent of the stretch of nearby sleeves.
          diffuseColor.rgb=vColor.rgb*(${skinShade}+.058*lint);
        }
        if(piece==1.){
          if(outfit.x>.5){
            float printMask;
            if(outfit.x>3.5){
              vec2 q=cm*vec2(.392,.218);
              q.x+=.46*sin(1.7*q.y+.74*q.x)+.39*sin(q.y*2.74-q.x*.48)+1.4;
              float wave=sin(q.x+1.5*cos(q.y))+cos(.85*q.y+1.7*sin(q.x*1.23));
              float aa=clamp(.65*fwidth(wave),.021,.74);
              printMask=1.-smoothstep(.589-aa,.589+aa,abs(wave)+.164*thread);
            }else if(outfit.x>1.5){
              // Project onto the sewn panels before skinning. Cross-fade
              // at the side seams where a front-only print stretches.
              vec3 plane=abs(cross(dFdx(tailorPos),dFdy(tailorPos)));
              float sidePrint=smoothstep(.72,1.29,plane.x/max(.00001,plane.z));
              float printY=clamp((tailorPos.y-26.)*.00446,.012,.584);
              vec4 frontInk=texture2D(map,vec2(.5+.016*tailorPos.x,printY));
              vec4 sideInk=texture2D(map,vec2(.5+.016*tailorPos.z,printY));
              vec4 inkMap=mix(frontInk,sideInk,sidePrint);
              printMask=outfit.x<2.5?inkMap.b:inkMap.a;
            }else{
              // The print follows the cut panels, including the sleeves.
              float t=(panel-166.)/136.;
              float row=t*9.;
              float width=fwidth(row);
              float aa=clamp(width*.5,.006,.22);
              printMask=1.-smoothstep(.09-aa,.09+aa,abs(fract(row)-.5));
              printMask=mix(printMask,.18,smoothstep(.22,.7,width));
              printMask*=1.-smoothstep(.88,.90,t);
            }
            vec3 ink=outfit.z>.42?vec3(.034,.054,.096):vec3(.89,.797,.663);
            diffuseColor.rgb=mix(diffuseColor.rgb,ink*fold,printMask*.94);
          }
          if(outfit.y>.5){
            float x=abs(fract(vMapUv.x)-.5);
            float t=(panel-166.)/136.;
            float edge=t-.74-.061*smoothstep(0.,.193,x)+.119*smoothstep(.208,.316,x);
            float strap=abs(x-.206)-.032;
            if(outfit.y>1.5){
              edge=t-.827-.084*smoothstep(.025,.16,x)+.136*smoothstep(.25,.36,x);
              strap=abs(x-.212)-.072;
            }
            // Rounded binding where each strap meets the neckline.
            float join=max(.0,.049-abs(edge-strap));
            float d=min(edge,strap)-5.1*join*join;
            float aa=clamp(.65*fwidth(d),.001,.018);
            cloth=1.-smoothstep(-aa,aa,d);
            float lip=exp(-49000.*(d+.006)*(d+.006));
            float stitch=exp(-112000.*(d+.013)*(d+.013));
            diffuseColor.rgb*=.57+.43*smoothstep(0.,.016,abs(d))+.31*lip-.24*stitch;
            // The shoulder slopes away from the neck. Use the actual
            // front panel to put the collarbones below the throat.
            float hollow=exp(-.17*tailorPos.x*tailorPos.x-.51*pow(abs(tailorPos.y-147.8),2.));
            float bone=tailorPos.y-146.18-.121*abs(tailorPos.x)-.27*sin(.61*abs(tailorPos.x));
            float collarBone=(exp(-1.88*bone*bone)-.73*exp(-.81*(bone-1.21)*(bone-1.21)))
              *smoothstep(.85,3.8,abs(tailorPos.x))*smoothstep(-.5,4.,tailorPos.z);
            float throat=1.-smoothstep(6.26,9.13,length(tailorPos.xz));
            // Match the throat where the head mesh meets an open neckline.
            float tint=${skinShade}-.035*throat;
            diffuseColor.rgb=mix(bareSkin*(tint-.119*hollow+.164*collarBone+.058*lint),diffuseColor.rgb,cloth);
          }
        }
        if(piece==4.&&vMapUv.y<.92){
          float t=(panel-327.44)/57.12;
          float fly=tailorPos.x-.46*smoothstep(1.7,1.9,t);
          float front=smoothstep(2.,6.,tailorPos.z)*smoothstep(1.65,1.78,t);
          float worn=weave.a*(.65+.65*smoothstep(.3,.9,t))+.26*lint;
          diffuseColor.rgb=diffuseColor.rgb*.76+weave.rrr*vec3(.054,.065,.076)*worn;
          diffuseColor.rgb*=1.-.5*front*exp(-2.9*fly*fly);
          float edge=abs(fract(vMapUv.x)-.5);
          float seam=max(front*exp(-5.*pow(abs(fly-1.6),2.)),smoothstep(.44,.48,edge));
          diffuseColor.rgb*=1.-.44*seam;
          diffuseColor.rgb+=vec3(.031,.018,.009)*seam*(.51+.43*cos(t*600.));
        }
        if(piece==5.){
          // Leather panels and welt. Keep the lace pattern above the sole.
          float x=fract(vMapUv.x)-.5;
          float d=(vMapUv.y-.5)/.022;
          float y=tailorPos.y-patternOffset.y;
          float toe=smoothstep(2.9,5.2,y);
          float panelEdge=abs(x)-.241+.003*(d-7.);
          float tongue=smoothstep(3.,5.,d)*(1.-smoothstep(11.9,12.5,d))*toe;
          float cord=abs(fract(.62*d-.49*abs(x))-.5);
          float lace=1.-smoothstep(.085,.17+min(.31,fwidth(d)*.24),cord);
          float piping=exp(-4300.*panelEdge*panelEdge);
          float welt=exp(-6.*(y-2.59)*(y-2.59));
          float cap=exp(-4.*pow(abs(d+5.*x*x-14.),2.));
          diffuseColor.rgb*=1.-.55*welt-.35*cap*toe-.31*piping*tongue;
          diffuseColor.rgb*=1.-.47*tongue*(1.-smoothstep(-.05,.05,panelEdge));
          diffuseColor.rgb+=vec3(.39,.34,.29)*lace*tongue*(1.-smoothstep(-.015,.026,panelEdge));
          cloth=0.;
        }
        float radius=length(vec3(tailorPos.x, max(0.,151.-tailorPos.y)*1.12,tailorPos.z));
        float seam=radius-9.17;
        float neck=1.-smoothstep(.0,.32,abs(seam));
        if(piece==2. || (outfit.y<.5 && piece==1. && tailorPos.y>144. && seam<.26)){
          // Rib-knit binding, with a sunken seam on the outer edge.
          float rib=atan(tailorPos.x,tailorPos.z)*(piece==2.?138.:104.)+.82*lint+.22*thread;
          float gain=1.-smoothstep(1.6,4.,fwidth(rib));
          fibre*=.87+.425*cos(rib)*gain;
          if(piece==1.)fibre*=1.-.56*neck;
          cloth=1.;
        }
        if(piece==4.&&vMapUv.y>=.92){
          // Recess in the metal pull tab.
          float slot=length(vec2(tailorPos.x*4.,(tailorPos.y-151.62)*1.44));
          diffuseColor.rgb*=.16+.94*smoothstep(.71,.96,slot);
          cloth=0.;
        }
        if(piece==3.){
          float tooth=tailorPos.y*3.2+.49*step(0.,tailorPos.x);
          float tape=smoothstep(.15,.23,abs(fract(vMapUv.x)-.5));
          diffuseColor.rgb*=mix(.48+.42*cos(6.283*tooth)*(1.-smoothstep(.24,.63,fwidth(tooth))),.049,tape);
        }
        if(outfit.w>.5){
          float seam=piece==2.?tailorPos.y-149.3+.17*tailorPos.z:
            tailorPos.y-152.7+.42*abs(tailorPos.x)+.39*tailorPos.z;
          float detail=exp(-19.*seam*seam)-.63*exp(-16.*(seam-.27)*(seam-.27));
          float stitch=sin(14.*tailorPos.x+.37*thread);
          // End the yoke before its projection doubles back on a raised sleeve.
          float yoke=1.-smoothstep(14.,21.,abs(tailorPos.x))*step(1.,patternOffset.y);
          diffuseColor.rgb*=1.+yoke*(-.49*detail+.19*stitch*exp(-32.*(seam+.39)*(seam+.39)));
          if(piece==1.){
            float collar=abs(radius-10.6);
            diffuseColor.rgb*=1.-.62*exp(-19.*collar*collar);
          }
        }
        diffuseColor.rgb*=mix(1.,fibre,cloth);
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // Perturb the lit surface in the same direction as the painted
        // fold. Derivatives are in world metres, so the effect falls off
        // naturally with distance and the mip chain removes fine relief.
        float height=(piece==1. || piece==4. ? .0038 : 0.)*fold+(knit?.00028*fibre:0.);
        vec2 gradient=vec2(dFdx(height),dFdy(height));
        if(cloth>.5){
          vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);
          vec3 tx=cross(b,normal),ty=cross(normal,a);
          float area=dot(a,tx);
          vec3 slope=tx*gradient.x+ty*gradient.y;
          normal=normalize(normal-slope*sign(area)/max(abs(area),1.e-10));
        }
      `).replace('#include <opaque_fragment>',`
        // The small ridges catch light even in very dark wool.
        outgoingLight+=totalSpecular*cloth*clamp(fibre-1.,-.92,.97)*.68;
        #include <opaque_fragment>
      `);
  };
  return (o,close=false)=>{
    knit.value=close;
    patternOffset.set(0,o.gender==='female'?6.7:0,o.gender==='female'?5.95:0,(o.hem??0)+.65*(o.fit??0));
    skin.copy(skinDye(o));
    const dye=new T.Color(o.top);
    style.set(['solid','stripe','dot','floral','brush'].indexOf(o.print),o.style==='tank'?2:Number(sleeveless(o.style)),.3*dye.r+.6*dye.g+.1*dye.b,Number(o.style==='jacket'));
  };
}
