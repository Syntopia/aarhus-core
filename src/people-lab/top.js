import { fabricUV, skinDye } from './fabric.js';
import { vec, mix, clamp, color } from './mesh.js';

const jacket=o=>o.style==='jacket';
const extra=o=>o.summer?-.58:o.style==='sweater'?0:.75;
function bodice(s,t){
  const uv=fabricUV(1,Math.max(-1,Math.min(1,s)),t);
  uv[0]+=1;
  return uv;
}
// A narrow folded strip shares the weights of the centre seam. A
// cylindrical welt would spend most of its triangles inside the cloth.
function binding(m,path,r,cloth,zip=false){
  for(const [p,w] of path){
    const i=m.count();
    for(const d of [-1,0,1]){
      const uv=zip?[3.5+d*.47,.95]:[.5,.95];
      m.vertex(p.clone().add(vec(d*r,0,d?-.055:r*.26)),cloth,w,...uv);
    }
    if(p===path[0][0])continue;
    for(let j=i;j<i+2;j++)m.faces[0].push(j-3,j-2,j+1,j-3,j+1,j);
  }
}

export function torso(m,o){
  const {rig,skin,loft,trim,light}=m, f=o.body.frame;
  const hip=rig.at('Pelvis'), neck=rig.at('Neck'), back=rig.at('Spine2');
  const top=color(o.top), high=jacket(o);
  const loose=o.style==='shift'||o.style==='midi';
  const waist=1+.225*o.build, chest=1+.167*o.build+.084*o.chest, shoulder=1+.135*o.shoulders;
  const fit=o.fit*(o.summer?.96:1.28)+extra(o);
  const hem=hip.y-2+(o.dress?0:o.hem*4)-(o.style==='cami'?2.4:0), collar=neck.y-1;
  const span=collar-hem, zip=[], draw=[];
  const shape=[
    [-.02,16,10,.5],[0,19.5,13.4,.74],[.014,19.7,13.5,.9],[.071,19.75,13.35,.96],
    [.079,19.9,13.25,.78],[.096,20.6,13.95,1],[.14,20.75,14.1,.95],[.18,20.3,13.7,.92],
    [.245,20.4,13.9,1],[.31,19.75,13.35,.98],[.42,19.3,12.95,1],
    [.56,20.6,13.4,1],[.66,21.7,13.7,1],[.745,22,13.4,.99],[.82,22.4,12.8,.99],
    [.9,22.9,11.1,1],[.95,20.7,9.3,.99],[.985,13.2,8.1,.98],
    [1,9.2,7.8,.93],[1.008,9.15,7.8,.69],[1.017,9.08,7.7,.82],
    [1.035,8.5,7.45,.85],[1.042,7.45,6.65,.71],[1.02,5.1,5.3,.39]
  ];
  // Independent section profiles from the two bind meshes. Half widths
  // and depths include ease over the body at the waist, ribs and shoulder.
  const female=rig.gender==='female';
  // Fit from the shoulder down so changing the hem cannot move the bust.
  // Loose layers bridge more of the space between the two dart points.
  const easeFront=high||o.style==='hoodie'?.83:loose?.68:o.style==='blouse'?.48:o.straps?.14:.34;
  const apex=neck.y-20.16-1.05*o.chest-1.34*o.body.old;
  const fullness=5.33+2.47*o.chest+.42*o.shape;
  // Forward ease for a fuller rib cage. The underlying bind pose
  // slopes back towards the neck, especially under a high collar.
  const forward=clamp(.19+o.build*.88+.21*o.chest);
  const spread=7.65+o.build*.9+o.chest*.55;
  if(female){
    const profile=[[14,9],[17.55,12],[17.75,12.15],[18.1,12.3],[18.2,12.4],
      [18.3,12.7],[18.1,12.63],[17.6,12.4],[16.4,11.86],[15.4,11.3],
      [14.55,10.8],[15.4,11.15],[16.65,11.5],[17.32,11.43],[17.75,10.7],
      [18.65,9.7],[17.72,8.4],[12.35,7.56],[8.93,7.36],[8.82,7.3],
      [8.64,7.18],[8.1,6.94],[7.2,6.3],[5,4.9]];
    profile.forEach(([x,z],i)=>{shape[i][1]=x;shape[i][2]=z;});
    shape[12][0]=.699;
  }
  function cut([t,x,z,l],s,c,a) {
    const low=clamp((.55-t)*3), bust=clamp(1-((t-.665)*4)**2);
    const rim=clamp((t-.94)*17);
    const upper=clamp((t-.7)*4), shoulderScale=mix(chest,shoulder,upper);
    const reg=mix(waist,shoulderScale,clamp(t*2));
    const radius= mix((x-(female?o.shape*.9:f*4.45)*clamp(t*3)*clamp((1-t)*12))*reg+fit,x,rim);
    const depth= mix((z-(female?o.shape*.45:f*1.6)*clamp(t*3))*mix(waist,chest,t)+fit,z,rim);
    const folds= (o.summer&&!o.dress?.77:1)*(.35*Math.cos(8*a+Math.sin(13*t))+.23*Math.cos(5*a-7*t)+.18*Math.sin(a*12+4*t))*
      (1-rim)*(.33+low*.73)*(high?clamp(Math.abs(s)*5):1);
    const creases=low*clamp((t-.07)*20)*Math.sin(t*43+s*2.7+.75*Math.cos(5*a)+o.fit*2)
      *(.55+.45*Math.sin(3*a+1.6))*(o.summer?.47:.58);
    const h=hem+t*span + (o.dress?3.5*clamp((.69-t)*2.42):0) - upper*(1.85*s*s + rim*2.7*c) + low*(folds*.54+1.15*c);
    const center=mix(hip.z,back.z,clamp(t*1.35));
    const front=female?mix(hip.z-1.6,neck.z+1,clamp((t-.32)*1.61)):mix(center,neck.z+1,clamp((t-.65)*3));
    const skirt=clamp((.51-t)*2.39)*clamp((t+.02)*50);
    const ease=Math.max(.82,1+.16*o.build+.049*o.fit);
    // Round the hip instead of letting the top end in a square shelf.
    const tuck=o.summer&&!o.dress?clamp((.19-t)*5.26):0;
    const hipWidth=((female?18:19.8)+o.body.hips)*ease;
    const lowFit=o.summer&&!o.dress&&t<.31?mix(hipWidth,(female?14.38:16.5)+o.build*3.1+o.waist*1.7,clamp(t/.32)):hipWidth*skirt;
    const width=Math.max(radius,lowFit)-.88*tuck*tuck;
    const thick=Math.max(depth,(female?12.75:14.15)*ease*skirt);
    const p=vec(s*(width+folds+creases),h,front+c*(thick+folds+creases));
    if(o.style==='tee'){
      // Ease over the hips, with a little fabric caught on one side.
      const gather=clamp(1-Math.abs(t-.105)*7);
      const side=s*Math.sign(o.fit||1);
      const ripple=gather*(.62+.54*Math.sin(5*a+o.hem*4));
      p.x+=s*(ripple-.57*tuck);
      p.z+=c*ripple;
      p.y+=low*(.76*side+.54*Math.sin(a*3+o.hem*5));
    }
    p.y+=tuck*(1.15*s*s-1.42*c*c+.37*Math.sin(5*a));
    p.z+=clamp(c*1.65)*o.build*low*2.3*(1-skirt);
    if(!female)p.z+=clamp(c*1.65)*bust*(.8+f*(loose?2.36:2.99))*(.9+.16*Math.sin(Math.abs(s)*5));
    // Separate waist and chest adjustments taper away at the hem and shoulders.
    const belly=clamp(1-Math.abs(t-.34)/.36);
    if(o.summer){
      p.x+=s*belly*(loose?2.45:-.45);
      if(loose)p.z+=c*belly*1.25;
      p.z-=c*belly*.52;
    }
    p.x+=s*belly*(o.waist*2.18-f*.68);
    p.z+=c*belly*o.waist*(c>0?3.7:1.75);
    if(!female)p.z+=c*bust*o.chest*1.7;
    let drape=1;
    if(female){
      // A fitted waist below the ribs with more ease at the side seams.
      const fitWaist=clamp(1-((t-.37)*3.9)**2);
      const volume=clamp((t-.36)*5)*clamp((.9-t)*6);
      p.x+=s*(.55*volume-(loose?.15:.85)*fitWaist);
      if(c>0){
        // A rounded front over a tapered rib cage. The fabric between
        // the dart points remains under tension. Allow a softer fall
        // below them and carry part of the fullness into looser tops.
        const x=Math.abs(p.x), dy=h-apex-.23*s;
        const u=(x-spread)/7.34, v=dy/(dy>0?10.76:6.62+2.71*easeFront);
        const round=Math.exp(-u*u);
        const bridge=clamp(1-x/spread);
        const dome=Math.exp(-v*v);
        const envelope=round+bridge*(.37+.252*easeFront);
        const fall=clamp(-dy/8)*clamp((dy+20)/9);
        p.z+=clamp(2*c)*(fullness*envelope*dome+(.74+1.32*easeFront)*fall*c);
        p.z+=clamp(c*2.7)*(.18+(high?2.16:1.55)*forward)*Math.exp(-((dy-1.53)**2)/81)*(.71+.29*round);
        p.z-=c*forward*fitWaist*(.52+.64*easeFront);
        // Ease the outside of the garment into the side panel, past the
        // widest point of the chest. Let the fabric hang clear of the
        // stomach, especially on straight-cut or loose garments.
        const side=clamp((x-spread)/4)*clamp(c*2.35);
        p.z+=dome*side*(1.71+.41*o.chest);
        p.x+=s*dome*side*(.56+.86*forward);
        p.z+=c*fitWaist*(.86+.44*easeFront+.44*o.fit);
        if(o.summer&&!o.dress){
          const slack=clamp((.55-t)*6)*clamp((t-.05)*8);
          p.z+=c*slack*(.49+.51*Math.sin(16*t-4*s+o.fit));
        }
        drape+=round*(.084*dome-.246*Math.exp(-((dy+6.8)**2)/14)*(1-.64*easeFront));
      }
      p.z-=c*.47*fitWaist;
      if(!o.dress&&o.summer){
        const flare=clamp((.28-t)*5);
        p.x+=s*flare*.24;
        p.z+=c*flare*(c>0?.49:1.04);
        if(o.style==='cami'){
          const over=clamp((.36-t)*7);
          p.z+=over*(c>0?.53:.91)*c;
          p.y+=over*(.88*s-.73*c+.47*Math.sin(3*a));
          p.x-=s*over*.93*clamp((.59+o.build)*1.3);
        }
      }
    }
    if(female&&!o.dress){
      // A soft break at the hip. The hem falls slightly at front and
      // back, with just enough room for the trousers beneath it.
      const edge=clamp((.18-t)*8);
      p.x-=s*edge*(o.summer?.48:1.04);
      p.y+=edge*(.86*s*s-.58*c*c+.42*s);
      p.y-=clamp(.17-t)*4.6*(o.style==='blouse'?2.4:1.18)*clamp(-c*1.52);
    }
    if(t<.68){
      p.x=Math.sign(s)*Math.max(Math.abs(p.x),Math.abs(s)*(14.25+o.build*2.1+o.waist*.65));
    }
    const w=t<.23?skin('Pelvis','Spine',t/.23):t<.46?
      skin('Spine','Spine1',(t-.23)/.23):skin('Spine1','Spine2',(t-.46)/.28);
    const light=l*drape*(1+.095*c+folds*.135+creases*.19-.24*Math.pow(Math.abs(s),8)*bust-.21*rim);
    if(o.summer&&!o.straps&&t>=.95){
      // A low binding curving over the shoulder and up the nape.
      const k=clamp((t-.95)/.092);
      p.y=neck.y-4.1+3.8*k-c*(.92+.83*k)-c*c*.42;
      p.x=s*mix(female?17.42:19.8,4.7,k);
      p.z=neck.z+1+c*mix(9.85,4.45,k);
    }
    if(o.straps&&t>=.95){
      // A sloping shoulder flows straight into the neck without a knit rim.
      const k=clamp((t-.95)/.09);
      // A concave transition to the neck avoids a flat, upward-facing
      // ledge at the base of the throat. Return the final edge inside.
      p.y=mix(p.y,neck.y-.55-1.05*c,k);
      if(female){
        p.y+=k*k*1.17-.33*k;
        if(t===1.02)p.y-=.7;
      }
      p.z=mix(p.z,neck.z+1+c*(female?3.58:4.98),k);
      p.x=mix(p.x,s*(female?3.74:5.13),k);
    }
    const panel=high?1-(female?.13:.34)*clamp((t-.67)*6.67):1;
    // Small ridges where the shoulder seam pulls on the cloth.
    if(o.portrait&&!o.straps&&t>.78){
      const taper=clamp((t-.78)*7)*clamp((1-t)*17);
      const ridge=Math.sin(17*a+2.7*t)+.64*Math.sin(26*a-5.3*t);
      p.z+=.14*ridge*taper*c;
      p.y+=.13*taper*ridge;
    }
    return [p,top.clone().multiplyScalar(light*panel),w,bodice(o.straps?p.x/25:.75*Math.asin(s),t)];
  }
  // Cut an opening on either side. Each sleeve ends on the very same
  // vertices as the torso, even when the arm swings above the shoulder.
  const n=light?16:32, count=n/2+8, holes=[];
  // Keep a row below the bust in Light. Reuse a collar row for it.
  const skip=female?[2,6,8,19,20,21]:[2,6,8,11,19,21];
  let rings=light?shape.filter((r,i)=>!skip.includes(i)):shape;
  if(o.summer&&!o.dress){
    // Light tops end in a narrow folded edge instead of the knit waistband.
    const x=female?17.87:19.62, z=female?12.43:13.8;
    rings=[[0,x-2.6,z-2.2,.59],[.01,x,z,.82],[.032,x,z+.1,.98],
      [.096,x,z,1],...rings.filter(([t])=>t>.1)];
  }
  if(o.dress){
    // Share the waist ring with the bodice. Negative rows run down from
    // the sash to the hem, in fractions of the selected skirt length.
    const levels=light?[1,.97,.76,.53,.31,.13]:[1,.988,.94,.81,.67,.57,.53,.51,.4,.31,.2,.11,.06];
    // The Light filter removes row 8 from a shirt. A dress needs the
    // actual waist ring for both its belt and its seated skirt range.
    rings=[...levels.map(t=>[-t]),shape[8],...rings.filter(([t])=>t>.245)];
  }
  // Three sections around the apex keep the silhouette rounded at
  // grazing angles. The armhole starts just above them.
  if(female)rings.splice(rings.indexOf(shape[11]),1,
    [.508,15,10.96,1],[.554,15.4,11.1,1],[.606,16.18,11.29,1],[.655,16.65,11.5,1]);
  const start=rings.indexOf(shape[12]);
  const seams=new Map();
  for(const sign of [1,-1]){
    const side=sign===1?'L ':'R ', pivot=rig.at(side+'UpperArm');
    const seam=[];
    for(let d=0;d<count;d++){
      const b=d<=2?0:d<=count/2-2?d-2:d<=count/2+2?n/4:d<=count-2?count-d-2:0;
      const i=sign===1?n/8+b:7*n/8-b;
      const j=start+2+sign*(d<=2?d:d<=count/2-2?2:d<=count/2+2?count/2-d:d<=count-2?-2:d-count);
      const a=d*Math.PI*2/count, s=sign*Math.sin(a), c=Math.cos(a);
      const x=(18.54-3*f-(o.summer?1.29:0))*shoulder+o.build*1.6+fit*.6;
      const p=vec(sign*(x+1.4*s*s),pivot.y-3.43-.45*f+(o.straps?7.18:7.95)*s,pivot.z+c*(10.2+fit*.7+o.build));
      if(female){
        const front=clamp(c*2);
        // Roll the front armhole into the side panel, where a flat
        // circular opening would leave a hollow under the shoulder.
        p.y+=.57+.56*s;
        p.z+=front*(1.9-1.42*s)-c*2.05;
        // Continue the outer chest into the lower front armhole.
        p.z+=front*clamp(-s*1.72)*(1.72+.57*o.chest);
        p.x+=sign*(.61-1.1*front);
        p.z+=forward*front*clamp(.38-s)*1.32;
      }
      const w=skin('Spine2',side+'Clavicle',.44+.18*s);
      seams.set(j*n+i,[p,color(o.top,(.93+.12*s+.04*c)*(high&&j>start?(female?.87:.66):1)),w,bodice(sign*.84,Math.max(o.straps?.74:0,rings[j][0]))]);
      seam.push(j*n+i);
    }
    holes.push({seam,side});
  }
  const first=m.faces[0].length;
  m.hemStart=m.seat?.length??0;
  const last=loft(n,rings,(row,s,c,a,j)=>{
    const i=Math.round(a*n/(2*Math.PI));
    if(row[0]<0&&o.dress){
      const waist=cut(shape[8],s,c,a);
      return skirtPanel(m,o,waist,-row[0],s,c,a);
    }
    const ring=seams.get(j*n+i) || cut(row,s,c,a);
    if(female&&!o.dress&&row[0]<.16){
      // A seated hem rides up at the back. A long camisole also needs
      // room for the raised thigh in front.
      const rear=clamp(-c*1.52);
      const front=o.style==='cami'?clamp(c*2):0;
      const tuck=clamp((.16-row[0])*7.5);
      const p=ring[0], lift=(rear*1.72+front*2.41)*tuck;
      if(lift)(m.seat??=[]).push(m.count(),p.y,p.z,p.y+lift,p.z+.87*rear*tuck);
    }
    return ring;
  },(i,j)=>j>start&&j<=start+4&&(i%(n/2))>=n/8&&(i%(n/2))<3*n/8);
  const base=last-(rings.length-1)*n;
  for(const {seam,side} of holes){
    const arm=sleeves(m,o,side,count);
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      m.faces[0].push(arm+i,arm+j,base+seam[j],arm+i,base+seam[j],base+seam[i]);
    }
  }
  m.relax(first,(x,y)=>.72*clamp((x-(female?9.8:6))/6)*clamp((y-(neck.y-32))/9)*clamp((35-x)/6)*
    (o.style==='tee'?clamp((y-neck.y+22)/6):1));
  if(o.print==='stripe'&&!o.straps)m.stripes={start:base,end:m.count(),hem,span};
  if(o.straps)m.shoulders={start:base+n*start,end:last+n};
  if(o.dress){
    // Cache only the back folds that need flattening against a chair.
    m.skirt={start:base,count:n*rings.indexOf(shape[8])};
  }
  if(o.dress&&!loose){
    const band=(s,c,a,t)=>{
      const [p,,w]=skirtPanel(m,o,cut(shape[8],s,c,a),t,s,c,a);
      p.x+=s*.79;p.z+=c*.79;
      return [p,color(o.straps?o.top:'#492c23',o.straps?.54:.95),w];
    };
    loft(n,[.105,.075,.016,.005],(t,s,c,a)=>band(s,c,a,t),()=>false);
    if(!o.straps&&!light){
      const path=[[0,.076],[.09,.076],[.09,.023],[-.09,.023],[-.09,.076],[0,.076]];
      trim(path.map(([a,t])=>{
        const [p,,w]=band(Math.sin(a),Math.cos(a),a,t);p.z+=.28;return [p,w];
      }),.24,color('#f2c271'));
    }
  }
  if(o.style==='blouse'){
    // A stitched placket, pearl buttons and a turned collar.
    const path=rings.filter(([t])=>t>=0&&t<=.985).map(row=>{
      const [p,,w]=cut(row,0,1,0);p.z+=female&&light?.105:.24;return [p,w];
    });
    if(female&&light)binding(m,path,.84,color(o.top,.77));
    else trim(path,.72,color(o.top,.77));
    let previous=-Infinity;
    for(let i=3;i<path.length;i+=female?1:light?2:3){
      const [p,w]=path[i];
      if(female&&p.y-previous<7.4)continue;
      previous=p.y;
      if(female&&light){
        const center=m.vertex(p.clone().add(vec(0,0,.47)),color('#f4dec6'),w,.5,.95);
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3;
          m.vertex(p.clone().add(vec(.49*Math.cos(a),.49*Math.sin(a),.21)),color('#d3bcab'),w,.5,.95);
          m.faces[0].push(center,center+1+j,center+1+(j+1)%6);
        }
      }else loft(7,[[.5,.48],[.94,.5],[1.08,.22]],([z,r],s,c)=>
        [p.clone().add(vec(s*r,c*r,z)),color('#f4dec6'),w]);
    }
    loft(22,[[-3.4,4.4],[.65,6.42],[.79,7.24],[-2.5,9.78]],([dy,r],s,c)=>{
      const point=clamp(1-Math.abs(Math.abs(s)-.5)*2.5)*clamp(c*2);
      return [vec(s*r,collar+dy-c*1.41-.72-point*clamp(.65-dy)*3.76,neck.z+1+c*r),
        color(o.top,dy>0?1.26:.8),skin('Spine2','Neck',.22)];
    });
  }
  if(high){
    const w=skin('Spine2','Neck',.15);
    const band=[[-4,10.1,.67],[1,9.9,1],[5,8.5,.93],[5.3,8.3,.78],[5.1,7.2,.44],[-1,6,.45]];
    if(o.portrait)band.splice(1,1,[-3.4,10.43,.93],[-2.8,10.31,.84],[-.81,10.04,.98],
      [.8,9.67,1],[3.3,8.71,.97],[4.67,8.63,.93]);
    loft(o.portrait?54:28,band,([dy,r,l],s,c,a)=>{
      const fold=clamp((dy+3)*.52)*(.16*Math.sin(a*6+.14*dy)+.23*Math.sin(a*3));
      const p=vec(s*(r+fold),collar+dy-c*2+.81*fold,neck.z+1+(r*.91+fold)*c);
      return [p,color(o.top,l),w,[2.5+.47*s,.95]];
    });
    const path=female?rings.filter(([t])=>t>=0&&t<=.95):shape.slice(1,19);
    for(const row of path){
      const [p,,w]=cut(row,0,1,0); p.z+=female&&light?.12:.34;
      zip.push([p,w]);
    }
    // Follow the centreline of the folded collar from bottom to top.
    // The points above .95 turn backwards underneath the knit band.
    if(female){
      for(const [dy,r] of band.slice(0,-2)){
        if(dy<-.95)continue;
        const fold=clamp((dy+3)*.52)*.16*Math.sin(.14*dy);
        zip.push([vec(0,collar+dy-2+.81*fold,neck.z+1.12+r*.91+fold),w]);
      }
    }else zip.push([vec(0,collar-5,neck.z+10.45),w],[vec(0,collar-1,neck.z+10.02),w],[vec(0,collar+3.1,neck.z+9.08),w]);
    // The teeth share the garment material, on a separate UV tile.
    if(light&&female){
      binding(m,zip,.56,color('#bdb2a4'),true);
      const [p]=zip.at(-2);
      loft(7,[[-2.63,.43,.78],[-.61,.39,1],[-.19,.47,.68],[.09,.28,.59]],([h,r,l],s,c)=>
        [p.clone().add(vec(r*s,h,.21-.41*h+.47*r*c)),color('#eee5db',l),w,[4.5+.43*s,.966+h*.014]]);
    }else{
      trim(zip,.47,color('#222328'));
      loft(5,zip,([p,w],s,c)=>[p.clone().add(vec(.225*s,0,.4+.19*c)),color('#bdb2a4'),w,[3.5,.95]]);
    }
    if(!light){
      loft(6,[[-.67,.47,.42],[-.51,.49,1.34],[1.89,.38,.99],[2.12,.28,.46],[2.45,.31,1.15]],
        ([h,r,l],s,c)=>[vec(r*s,collar+h,neck.z+10.42-.32*h+.39*c),
          color('#bdbab1',l*(.97+.54*s)),w,[4.5+.43*s,.94+h*.014]]);
      const chest=[.14,.28,.42,.55,.68].map(a=>{
        const [p,,w]=cut([.68,21.8,13.65,.9],Math.sin(a),Math.cos(a),a);
        return [p.add(vec(0,0,.32)),w];
      });
      trim(chest,.34,color(o.top,.37));
      trim(chest.slice(0,2),.18,color('#999688'));
    }
    if(!light)for(const d of [-1,1]){
      const welt=shape.slice(6,11).map(row=>{
        const a=d*(.49+row[0]*1.17);
        const [p,,w]=cut(row,Math.sin(a),Math.cos(a),a);
        return [p.add(vec(.18*d,0,.15)),w];
      });
      trim(welt,.52,color(o.top,.54));
    }
  }
  if(o.style==='hoodie'){
    const w=skin('Spine2');
    loft(32,[[.68,6,5,.53],[.76,11,9,.72],[.87,14,11,.99],[.94,15,11.3,.88],
      [.98,15.2,11.5,1],[1.04,13.7,11,.9],[1.06,12.6,10.8,.78],[1.05,11,10,.54],[.98,7,9,.42]],
    ([t,x,z,l],s,c)=>{
      const y=hem+span*t+clamp(c*2)*((1-t)*span*.6-3*c)+1.4*s;
      return [vec(s*x,y,neck.z-1.6+c*z-7*clamp((1-t)*6)),color(o.top,l),w];
    });
    if(!light)for(const d of [-1,1]){
      draw.length=0;
      for(const row of shape.slice(12,19)){
        const a=d*(.19+.13*clamp((row[0]-.86)*12));
        const [p,,w]=cut(row,Math.sin(a),Math.cos(a),a);
        p.z+=.61;
        if(row[0]>.94)p.z=Math.max(p.z,neck.z+9);
        draw.push([p,w]);
      }
      draw[0][0].y+=d*1.7;
      trim(draw,.26,i=>color(i?'#e1d5bc':'#55514b'));
    }
  }
}

function skirtPanel(m,o,[p],t,s,c,a){
  const midi=o.style==='midi', gathered=o.style==='shift';
  const flare=gathered?5.3:midi?4.7:o.straps?4.15:4.29;
  const length=(midi?68:gathered?46:o.straps?48:53)+o.hem*7;
  const fold=(1.13*Math.sin(a*5+t*.72)+.79*Math.sin(a*3-t*.6)+.52*Math.cos(7*a+.26))*Math.sqrt(t);
  const shift=clamp((t-.05)*3.1), panel=clamp(t*1.85);
  const x=(19.38+o.body.hips*.84)*(1+.15*o.build)+o.fit;
  p.x=mix(p.x,s*(x+flare*t+fold),panel);
  p.y-=length*t+t*t*(.67*Math.sin(5*a)+.34*Math.cos(9*a)+(midi?1.2:2.9)*c);
  p.z=mix(p.z,c*(15.9+2.35*o.build+.74*flare*t+fold)-1,panel);
  // From the knee down the material hangs closer to vertical. Ease
  // the pull from the leading thigh into the folds across the front.
  const drop=clamp((82-p.y)/27);
  const knees=clamp(1-Math.abs(Math.abs(s)-.4)*2);
  p.z+=drop*(c>0?c*(.85*knees-3)+.36:-.96+2.1*c);
  p.y-=drop*(1.9+1.4*s*s);
  if(midi){
    // Leave room between the knees as they pass one another. The
    // middle column averages both legs and needs extra depth.
    const free=clamp((66-p.y)/19);
    p.z+=free*c*(2.92+2.83*clamp(1-Math.abs(s)*2.6));
  }
  // Blend across the front and back folds. The sides ride with the nearest
  // thigh so the fabric lifts on a step without a separate cloth solver.
  // Bring the third weight continuously to zero before exchanging
  // pelvis and spine for the calves at knee height.
  const hang=.13*clamp((p.y-57)/10)*clamp(t*2);
  const follow=clamp((m.rig.at('Pelvis').y-p.y)/18)*(1-hang), left=clamp(.5+s*(.71+.35*drop));
  const weights=[[m.rig.joint('Pelvis'),m.rig.joint('Spine'),m.rig.joint('L Thigh'),m.rig.joint('R Thigh')],
    [(1-follow)*shift,(1-follow)*(1-shift),follow*left,follow*(1-left)]];
  if(p.y<57){
    // Longer skirts bend over the knees. Transfer the two spare weights
    // from the pelvis and lower back to the corresponding calves.
    const knee=clamp((57-p.y)/18)*.72;
    weights[0][0]=m.rig.joint('L Calf');weights[0][1]=m.rig.joint('R Calf');
    weights[1]=[knee*left,knee*(1-left),(1-knee)*left,(1-knee)*(1-left)];
  }
  const seam=gathered&&(t===.53||t===.13);
  const shade=(.96+fold*.24+.06*c)*(seam?.55:t>.985?.69:1);
  const cloth=color(o.top,shade), uv=bodice(.68*Math.asin(s),.245-length*t/61);

  return [p,cloth,weights,uv];
}

// Adjust a small set of bind positions once on entering or leaving a seat.
// At a right angle the rear of the skirt becomes the bottom of the seat.
export function seatSkirt(g,seated,riding=false){
  const {skirt,seat}=g.userData;
  if(seat&&(!!seat.seated!==seated||!!seat.riding!==riding)){
    seat.seated=seated;
    seat.riding=riding;
    const pos=g.attributes.position, points=seat.points;
    // Each entry contains an index, then the standing and seated YZ
    // coordinates. Only the shirt hem changes on a bicycle.
    for(let i=0;i<points.length;i+=5){
      const d=seated&&(!riding||i>=seat.hemStart)?3:1;
      pos.setY(points[i],points[i+d]);
      pos.setZ(points[i],points[i+d+1]);
    }
    const start=points[0],end=points[points.length-5];
    pos.addUpdateRange(start*3,(end+1-start)*3);
    pos.needsUpdate=true;
  }
  if(!skirt||(!!skirt.seated===seated&&!!skirt.riding===riding))return;
  skirt.riding=riding;
  skirt.seated=seated;
  const pos=g.attributes.position;
  skirt.rest??=pos.array.slice(skirt.start*3,(skirt.start+skirt.count)*3);
  if(!seated)pos.array.set(skirt.rest,skirt.start*3);
  else for(let i=0;i<skirt.count;i++){
    const x=skirt.rest[3*i],y=skirt.rest[3*i+1],z=skirt.rest[3*i+2];
    const t=clamp((88-y)/18);
    // Pull up the sides of long hems where a raised calf exits the skirt.
    const tuck=t*clamp((65-y)/20)*clamp((12-z)/12);
    // The front becomes the upper surface of the lap. Let it settle
    // onto the thighs instead of standing up at the hem.
    const knee=clamp((73-y)/22);
    // A cyclist needs extra room above the higher knee and no
    // flattening across a full chair seat.
    const lap=mix(z,Math.min(z,riding?15.6:13.6-2.9*knee),t);
    const corner=clamp((Math.abs(x)-10)/11);
    const hang=t*clamp((62-y)/17);
    // On a chair the longer panel must fall behind the calves. A
    // straight continuation of the lap cuts across the shin.
    const calf=clamp((52-y)/11);
    const back=riding?-14.6:-9.2-(y-54)*.23-12.1*calf;
    // Ease over the outside of the rising thigh. Draw the back of
    // the hem up behind the knee to clear the descending calf.
    const thigh=riding?clamp((94-y)/12)*clamp((y-55)/15):0;
    const raised=riding?clamp((69-y)/16)*clamp((6-z)/14):0;
    pos.setXYZ(skirt.start+i,x*(1-(riding?.025:.14)*t+.082*thigh),y+(5.4+(riding?0:3.1)*calf)*tuck-2.8*hang+raised*10,
      mix(lap,Math.max(lap,back),t)-corner*(riding?.76:3.1)*knee-thigh*2.7*clamp((2-z)/12));
  }
  pos.addUpdateRange(skirt.start*3,skirt.count*3);
  pos.needsUpdate=true;
}

function sleeves(m,o,side,count){
  const {rig,skin,loft,light}=m, f=o.body.frame;
  const S=rig.at(side+'UpperArm'), E=rig.at(side+'Forearm'), H=rig.at(side+'Hand');
  const axis=E.clone().sub(H).normalize(), shoulder=S.clone().sub(E).normalize();
  const sign=side==='L '?1:-1;
  const rows=[
    [-.079,1.3,.43],[-.094,4.43,.68],[-.087,4.52,.79],[.14,4.86,.8],[.16,4.8,.68],
    [.18,5.61,.91],[.24,5.9,1],[.3,5.62,.92],[.42,6.25,1],[.55,6.28,1],
    [.74,6.75,.95],[.84,6.83,.98],[1,6.98,.91],[1.04,6.59,.98],
    [1.17,6.99,.98],[1.42,7.44,1],[1.65,7.88,.98],[1.84,8.05,.99],[1.98,7.55,.97]
  ];
  let rings=light?rows.filter((r,i)=>![2,4,6,8,10,13,15,16,17].includes(i)):rows;
  const skinTone=skinDye(o);
  if(o.summer){
    const bare=[[-.15,1.31,.95],[-.054,2.44,1.05],[.04,2.78,1.09],[.16,3.12,1.05],[.48,4.34,1],[.71,4.91,.99],
      [.91,4.55,.97],[1,4.64,.96],[1.17,4.77,1],[1.4,5.23,1],[1.62,5.4,1],[1.83,5.91,1],[1.98,5.82,.94]];
    const cuff=o.style==='midi'?.69:o.style==='blouse'?.88:o.style==='shift'?1.14:o.style==='tee'?1.39:1.55;
    const exposed=bare.filter(([t])=>o.straps||t<cuff-.035).map(row=>[...row,true]);
    rings=o.straps?exposed:[...exposed,[cuff,5.34,.66,true],[cuff,5.38,.54],
      [cuff,7.23,.74],[cuff+.056,7.26,1.09],[cuff+.098,7.01,.57],...rows.filter(([t])=>t>cuff+.12)];
    if(o.style==='midi'||o.style==='shift'){
      for(const row of rings)if(!row[3]&&row[0]>cuff){
        row[1]+=o.style==='shift'?1.93*clamp((1.75-row[0])*2):2.32*clamp((row[0]-.77)*5)*clamp((1.86-row[0])*3);
      }
    }
    if(light)rings=rings.filter(([t])=>t!==.16&&(t!==1.83||o.straps&&o.body.f)&&t!==1.84&&
      (t!==.71||rig.gender==='female'&&cuff>=.8&&!o.straps)&&
      !(rig.gender==='female'&&!o.straps&&t===.91&&cuff>=1.14));
  }
  const rim=o.summer&&m.wrists?.[side];
  if(rim?.length){
    rings=rings.filter(([t])=>t>0);
    rings[0]=[.155,2.75,1.01,true];
    // Walk the two perimeters by angle, joining the hand's irregular
    // opening to the evenly spaced forearm without changing either UV.
    const start=m.count(),uv=o.straps?bodice(sign*.84,.93):[.5,.922];
    m.joins??=[];
    for(const {p,w,ids} of rim){
      const i=m.vertex(p,skinTone,w,...uv);
      m.joins.push({i,ids});
    }
    const cuff=m.count();
    for(let i=0,j=0;i<rim.length||j<count;){
      const h=start+i%rim.length, a=cuff+j%count;
      const next=i<rim.length?(rim[i+1]?.angle??rim[0].angle+2*Math.PI):Infinity;
      if(j===count||next<(j+1)*2*Math.PI/count){
        m.faces[0].push(h,start+(++i)%rim.length,a);
      }else m.faces[0].push(h,cuff+(++j)%count,a);
    }
  }
  return loft(count,rings,([t,r,l,bare],s,c,a)=>{
    const upper=clamp((t-.74)*2.1), cap=clamp((t-1.6)*2.1);
    const along=axis.clone().lerp(shoulder,upper).normalize();
    const u=vec().crossVectors(along,vec(0,0,1)).normalize(), v=vec().crossVectors(u,along);
    const p=t<1?H.clone().lerp(E,t):E.clone().lerp(S,t-1);
    p.x+=sign*(cap*(1.32*o.shoulders+.5*o.build-.42)+clamp(t)*(.68*o.build+.64*o.fit));
    const fold=(.35*Math.cos(a*4+t*6)+.25*Math.sin(a*2-17*t))*clamp((t-.16)*9)*(1-cap);
    const bunch=Math.exp(-((t-.28)**2)*50)+.69*Math.exp(-((t-1)**2)*31);
    const wrinkle=bunch*Math.sin(33*t+2.6*c+.85*s*sign);
    const width=bare?r*(1-f*.117+.1*o.build):
      r*(.927-f*.17+.126*o.build)+fold*.66+.48*wrinkle+clamp((t-.16)*8)*(o.fit*.58+extra(o)*.51);
    const local=t<1.6?clamp((t-.05)*4)*clamp((1.6-t)*4):0;
    const spread=rig.gender==='female'&&!bare&&o.summer?
      (o.style==='blouse'?.48:.12)*local:0;
    p.addScaledVector(u,s*(width-spread)).addScaledVector(v,c*(width+cap*.52-spread));
    if(!bare)p.addScaledVector(along,fold+.28*wrinkle);
    else{
      // The outside of the forearm swells below the elbow and
      // narrows back to the two bones of the wrist.
      const muscle=clamp(1-((t-.68)*2.1)**2);
      p.addScaledVector(u,s*muscle*(.37+.39*s*sign));
      p.addScaledVector(v,muscle*(.29*c-.42));
      if(rig.gender==='female'){
        // Flatten the wrist across the palm, keep the head of the ulna
        // and give the upper arm some depth below the sleeve.
        const wrist=clamp((.41-t)*2.87);
        const biceps=clamp(1-((t-1.54)*2.65)**2);
        p.addScaledVector(u,s*(-.41*wrist-.61*muscle-.31*biceps)-sign*.32*wrist);
        p.addScaledVector(v,c*(.33*biceps+.61*wrist-.31*muscle)+biceps*.33);
        if(t<0)p.lerp(H,-.41*t);
      }
    }
    const capMix=clamp((t-1.69)*3.42);
    p.x=mix(p.x,sign*(Math.abs(S.x)+1.46-.38*f+o.shoulders*1.48+o.build*1.4+o.fit*.74+2.54*s*sign),capMix);
    if(rig.gender==='female'){
      p.x+=sign*capMix*(o.straps?.22:.54);
    }
    if(o.summer){
      const taper=f*clamp(t*1.22)*clamp((2-t)*2);
      p.x-=sign*(cap*(o.body.f?.68:1.21)+.23*taper);
      p.y-=taper*.36;
    }
    p.y=mix(p.y,S.y-4.79-.71*f+(rig.gender==='female'?.76:0)+(o.summer?6.34:7.18)*s*sign,capMix);
    p.z=mix(p.z,S.z+c*(8.8+o.build+o.fit),capMix);
    if(t<.14){
      const blend=clamp((.14-t)*5.3);
      const hand=rig.at(side+'Finger2').clone().sub(H).normalize();
      const rot=vec().crossVectors(axis,hand.negate());
      // Let the turned wrist carry the end of the sleeve.
      p.addScaledVector(vec().crossVectors(rot,p.clone().sub(H)),blend);
    }
    const handBlend=bare&&rim?.315:.175;
    const w=t<.69?skin(side+'Forearm',side+'Hand',(handBlend-t)*2.65):
      t<1.6?skin(side+'Forearm',side+'UpperArm',clamp((t-.69)/.62)):
      skin(side+'UpperArm',side+'Clavicle',capMix*(.49+.15*s*sign));
    if(bare)return [p,skinTone.clone().multiplyScalar(l*(.94+.08*c+.095*Math.cos(3*a+3.7*t)-.18*Math.exp(-((t-.99)**2)*130))),w,
      o.straps?bodice(sign*.84,.93):[.5,.922]];
    const panel=jacket(o)?1-(o.body.f?.13:.34)*clamp((t-.81)*1.21):1;
    return [p,color(o.top,panel*l*(.98+wrinkle*.087+fold*.22+.12*s*sign)),w,bodice(sign*.7+s*.28,t*.5)];
  },()=>false);
}
