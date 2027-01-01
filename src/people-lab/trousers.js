import { proportions } from './identity.js';
import { fabricUV, skinDye } from './fabric.js';
import { vec, mix, clamp, color, tau } from './mesh.js';

// Each leg runs from the front inseam around the outside to the back,
// then across the inside. The inner quarter of the last ring is shared.
// Above it, the two open arcs join at centre front and back to form one seat.
export function trousers(m,o) {
  const {rig,skin,vertex,trim,light}=m, cloth=color(o.pants);
  const n=light?12:20, end=n*3/4, faces=m.faces[0], shared=new Map();
  const denim=o.bottom==='jeans', shorts=o.bottom==='shorts';
  const relaxed=o.cut==='relaxed', tapered=o.cut==='tapered';
  const size=1+.16*o.build+.049*o.fit, lower=(relaxed?1.18:tapered?.91:1)*(denim?.99:1);
  const {hips}=o.body??proportions(o);
  const female=rig.gender==='female';
  const half=((female?16.9:18.65)+hips)*size;
  const rows=[
    // height in leg segments, half width, depth, shading
    [-.054,4.2,4.4,.42],[-.054,7.1,7.15,.77],[-.04,7.13,7.2,.96],
    [.008,7.05,7.25,.99],[.02,6.96,7.17,.77],[.05,7.56,7.65,1.04],
    [.096,7.36,7.27,.91],[.155,7.38,7.4,1.02],[.23,7.16,7.16,.94],
    [.34,7.09,7.18,.99],[.57,7.36,7.86,1],[.71,7.33,7.65,1],
    [.81,7.23,7.29,.94],[.886,7.25,7.48,1],[.953,7.13,7.31,.95],
    [1.01,7.34,7.71,1],[1.08,7.58,7.93,1],[1.21,8.05,8.7,1],
    [1.42,8.91,9.95,1],[1.55,9.36,10.64,.98],[1.63,9.58,11,.96],
    [1.71,9.8,11.38,.93],[1.8,10,11.89,.94],[1.88,10,12.35,.96],
    [1.96,10,12,.87],[2.04,9,10.3,.76],[2.18,8.4,9.2,.63]
  ];
  if(female){
    for(const row of rows){
      const t=row[0];
      row[1]*=.91+.045*clamp(t-1);
      row[2]*=.926+.06*clamp(t-1);
    }
  }
  const all=light?rows.filter((r,i)=>![3,4,6,8,11,13,16,19,22].includes(i)):rows;
  const rings=shorts?[[1.17,7.1,7.3,.51],[1.17,9.55,9.9,.8],[1.21,9.55,9.9,1],
    [1.235,9.46,9.8,.73],...all.filter(([t])=>t>1.3)]:all;
  const saddle=1.71;
  for(const sign of [1,-1]){
    const side=sign===1?'L ':'R ';
    const foot=rig.at(side+'Foot'), knee=rig.at(side+'Calf'), hip=rig.at(side+'Thigh');
    if(o.dress||shorts){
      const leg=skinDye(o);
      // The visible leg ends inside the skirt or the rolled cuff.
      const bare=[[-.067,3.12,.7],[.13,3.33,.91],[.27,3.98,1],[.48,5.77,1],
        [.63,6.29,1],[.82,5.54,.98],[.95,5.17,.92],[1.04,5.37,1],[1.23,6.27,1],
        [1.39,7.25,.84],[1.52,6.92,.56],[1.68,5.72,.38]];
      m.loft(16,o.dress?bare:bare.slice(0,10),([t,r,l],s,c)=>{
        const p=t<1?foot.clone().lerp(knee,t):knee.clone().lerp(hip,t-1);
        const w=t<.22?skin(side+'Calf',side+'Foot',(.17-t)*3):
          skin(side+'Calf',side+'Thigh',(t-.85)*3.35);
        const width=r*(1+(.09+.08*clamp(t-1))*o.build)*(1-.05*o.body.f);
        p.x+=s*width;
        p.z+=c*width*1.12-.98*clamp(1-Math.abs(t-.61)*3);
        // Taper the hidden end before it reaches the fitted waistband.
        if(o.dress){
          p.z-=clamp((t-1.37)*3)*1.6;
          // Recess the buried top edge under the back panel. The
          // rising thigh can otherwise pierce it on the pedal upstroke.
          if(female){
            const inset=clamp((t-1.36)*3.1);
            p.x-=inset*width*s*.5;
            p.z+=inset*(clamp(-c*1.6)*3.18-1.36*c);
          }
        }
        return [p,leg.clone().multiplyScalar(l*(.96+.12*c)),w,[.5,.922]];
      });
      if(o.dress)continue;
    }
    function cut([t,rx,rz,l],u) {
      const a=tau*(u-.125), s=Math.sin(a), c=Math.cos(a);
      const p=t<1?foot.clone().lerp(knee,t):knee.clone().lerp(hip,t-1);
      const calf=clamp(1.48-t), ankle=clamp(1-t*3.1), atKnee=clamp(1-Math.abs(t-.955)*4.65);
      const wave=sign*.83+a*.93;
      const folds=clamp((t+.04)*15)*(
        ankle*(1.04*Math.sin(52*t+2.3*Math.sin(wave))+.29*Math.sin(79*t-3*a))+
        atKnee*(.58*Math.sin(42*t+2.4*Math.cos(a)+sign)+.21*Math.sin(54*t-3*a)));
      const drape=(.24*Math.sin(5*a+t*3.1)+.14*Math.sin(8*a-t*4.4))*clamp(1.8-t);
      const width=mix(size+.038*o.hips,(1+.083*o.build+.052*o.fit)*lower,calf*.95)*(1-(relaxed?.05:tapered?.083:.119)*clamp(1.13-1.8*t));
      const radius=rx*width*(denim?1-.049*clamp((1.71-t)*3):1)+folds+drape+clamp((t-1.22)/.48)*.55*hips;
      const gap=.15+clamp((1.69-t)*2.65)*1.13;
      const cx=Math.abs(p.x)-clamp(t-1)*.86;
      let x=Math.max(gap,cx+radius*s);
      let z=p.z+c*(rz*width+drape+folds+.32*ankle)-.72*Math.exp(-((t-.58)**2)/.08);
      // A forward break against the tongue and a longer hem over the heel.
      p.y+=ankle*(.43+c*.74+.22*Math.sin(2*a+sign))+folds*.72;
      z+=ankle*.14;
      const blend=clamp((t-1.44)/.27), inner=u>.75;
      // Tuck inside the actual garment hem, even with a long fitted top.
      const seat=clamp((t-saddle)/.22);
      const waist=clamp((t-1.82-.1*o.hem+(o.style==='cami'?.075:0))/.32);
      const arc=u/.75*Math.PI;
      if(blend>0){
        const edge=inner?0:Math.sin(arc);
        const underTop=female&&o.style==='cami';
        const outer=half*(1-(underTop?.218:.185)*waist);
        const X=outer*edge*(1-.09*(1-seat)*(1-edge));
        const C=inner?-Math.cos((u-.75)*4*Math.PI):Math.cos(arc);
        const rounding=1-seat;
        const Z=rz*size*(1-(underTop?.32:.29)*waist)*C*(1-rounding*.18*Math.pow(Math.abs(C),6))
          +rounding*edge*clamp(C*3)*2.4 -
          (.39+1.25*clamp(-C*2.7))*(1-waist);
        x=mix(x,X,blend);
        z=mix(z,Z,blend);
        if(female){
          // The last ring is hidden inside the shirt. Recess just that
          // part, so the trousers still fill the hips below a short hem.
          const inset=clamp((t-2)*5.56);
          x*=1-.185*inset;
          z=z*(1-.15*inset)-waist*1.35;
        }
        p.y-=blend*(1-seat)*((inner?3.5*(1-C*C):0)+1.85*(1-edge));
      }
      p.x=x*sign;p.z=z;
      const w=t<.21?skin(side+'Calf',side+'Foot',clamp((.18-t)*2.1)):
        t<1.38?skin(side+'Calf',side+'Thigh',(t-.845)*3.2):
        skin(side+'Thigh','Pelvis',clamp((t-1.58)*2.93)+clamp((5-x)/5)*clamp((t-1.5)/.21)*.51);
      // Shared vertices must flex with both legs.
      if(t>=saddle&&(inner||u===0||u===.75)){
        const leg=(1-seat)*.26;
        w[0]=[rig.joint('Pelvis'),rig.joint('L Thigh'),rig.joint('R Thigh'),0];
        w[1]=[1-leg*2,leg,leg,0];
      }
      const dim=l*(1+.19*folds+.09*drape+.04*c-.17*clamp(-s)*clamp(t-.63));
      const uv=fabricUV(2,mix(s,2*x/half-1,blend),.04+t*.42+
        .013*s*sign*clamp(1-Math.abs(t-1)*3)+clamp((1.7-t)*4)*(.011*sign+.008*Math.sin(7*t+sign+o.fit*4+s*2)));
      if(denim)uv[0]+=4;
      return [p,w,dim,uv];
    }
    let prev;
    for(const row of rings){
      const t=row[0], top=t>saddle, ids=[];
      for(let j=0;j<(top?end+1:n);j++){
        const common=t>=saddle&&(j===0||j>=end), key=t+':'+j;
        if(common&&sign<0){ids.push(shared.get(key));continue;}
        const [p,w,dim,uv]=cut(row,j/n);
        const id=vertex(p,cloth.clone().multiplyScalar(dim),w,...uv);
        if(common)shared.set(key,id);
        if(rig.chair&&t>=1.55&&t<=1.96&&p.z<-4){
          // Compress the back against a 46 cm seat. The local y and z
          // components of the skinned vertical tell us how far to move
          // in bind space. Retain the rounded edges at the sides.
          let y=0,z=0,h=0;
          for(let k=0;k<4;k++){
            const i=w[0][k]*4, weight=w[1][k], d=rig.chair;
            y+=weight*d[i+1];z+=weight*d[i+2];
            h+=weight*(p.x*d[i]+d[i+3]);
          }
          h+=p.y*y+p.z*z;
          const pad=clamp((t-1.54)*6)*clamp((1.967-t)*11)*clamp((-p.z-4)*.24);
          const target=.46/rig.unit+.051*Math.max(0,Math.abs(p.x)-8)**2+15*clamp(t-1.81);
          const offset=(target-h)*pad*clamp((target+10.5-h)*.21)/Math.max(.15,y*y+z*z);
          if(Math.abs(offset)>.02)(m.seat??=[]).push(id,p.y,p.z,p.y+y*offset,p.z+z*offset);
        }
        ids.push(id);
      }
      if(prev)for(let j=0;j<(top?end:n);j++){
        const k=(j+1)%n, a=sign>0?j:k,b=sign>0?k:j;
        faces.push(prev[a],prev[b],ids[b],prev[a],ids[b],ids[a]);
      }
      prev=ids;
    }
    if(!light){
      const seam=(row,u,dx,dz)=>{
        const [p,w]=cut(rows[row],u);return [p.add(vec(sign*dx,0,dz)),w];
      };
      const stitch=denim?color('#b99565',.68):color(o.pants,.53);
      trim(rings.slice(1,-2).map(row=>{
        const [p,w]=cut(row,.375);
        return [p.add(vec(sign*.05,0,0)),w];
      }),denim?.128:.09,stitch);
      trim([seam(23,.55,.18,-.34),seam(22,.55,.2,-.33),seam(21,.56,.16,-.33),
        seam(20,.618,0,-.35),seam(21,.675,0,-.35),seam(22,.685,0,-.33)],.145,stitch);
      trim([seam(22,.685,0,-.33),seam(23,.69,0,-.33),seam(23,.618,.14,-.38),seam(23,.55,.18,-.34)],.14,stitch);
      trim([seam(24,.18,.1,.13),seam(23,.212,.12,.12),seam(22,.26,.13,.1),
        seam(21,.32,.13,.1),seam(20,.363,.12,.07)],.165,stitch);
    }
  }
}

export function shoes(m,o,side) {
  const {rig,skin,loft,trim,light}=m;
  const ankle=rig.at(side+'Foot'), toe=rig.at(side+'Toe0');
  const forward=toe.clone().sub(ankle).setY(0).normalize(), across=vec(forward.z,0,-forward.x);
  const shoe=color(o.shoe), rubber=color('#ede9dd'), scale=.98-.114*o.body.f-.02*o.shape;
  const pos=(x,y,z)=>ankle.clone().setY(y).addScaledVector(across,x*scale).addScaledVector(forward,z*scale);
  const weights=z=>skin(side+'Foot',side+'Toe0',(z-10)*.095);
  const rows=[
    [.2,4.7,6,12.4,.26],[.52,5.25,6,13,.64],[1.05,5.3,6,13.2,.91],
    [2.4,5.26,6,13.2,1],[2.68,5.2,6,13,.85],[2.85,5.14,6,13,.72],
    [3.15,5.07,6,12.97,.92],[4.8,4.97,6,12.8,1],[5.65,4.8,5.3,11.85,1],
    [7.6,4.6,2.7,8.65,.92],[9,4.35,.2,6.1,.86],[10,4.1,-.4,5.3,.92],[10.3,3.8,-.4,5.1,.61],
    [10.7,3.1,-.12,3.69,.5]
  ];
  // Spend the close female mesh budget on the bodice and hands. The shoe
  // already has painted panels and a separate flexible outsole.
  loft(o.body.f?(light?16:18):22,light?rows.filter((r,i)=>![1,3,5,7,11,12].includes(i)):rows,([y,w,z,len,l],s,c)=>{
    const curve=x=>Math.sign(x)*Math.abs(x)**.8;
    const d=z+len*curve(c);
    const p=pos(curve(s)*w*(.94+.115*c),y+Math.max(0,d-14)**2*.026,d);
    // Local coordinates keep the tongue and laces attached as the toe
    // rolls. Use the existing geometry laces for the studio close-up.
    const sole=y<2.8;
    const leather=shoe.clone().multiplyScalar(.69+.19*c-.17*s*s);
    const tint=sole?rubber.clone().multiplyScalar(.69):leather;
    return [p,tint.multiplyScalar(l),weights(d),light?[5.5+.47*curve(s),.5+d*.022]:undefined];
  });
  // A short sock bridges the ankle when the cuff lifts as the toe rolls.
  if(!o.dress&&o.bottom!=='shorts')loft(12,[[7,3.8],[11,3.85],[16,4.12]],([y,r],s,c)=>
    [pos(s*r,y,c*r*1.12),color('#383633'),skin(side+'Foot',side+'Calf',(y-7)/9)]);
  // The outsole flexes with the toe on push-off, just like the upper.
  loft(14,[[.2,.01,.01],[.2,4.8,12.6]],([y,x,z],s,c)=>{
    const d=6+c*z;
    return [pos(x*s,y+Math.max(0,d-14)**2*.026,d),color('#4b423b'),weights(d)];
  });
  if(light)return;
  for(let i=0;i<5;i++){
    const z=5+i*1.49, y=10.4-.32*z;
    trim([-1,0,1].map(k=>[pos(2.42*k,y+.8-.58*k*k,z+.21*k*(i%2?1:-1)),weights(z)]),.225,rubber);
  }
  for(const s of [-1,1]){
    trim([[-3,4,3.94],[1,4.3,4.46],[5,4.8,4.8],[10,6.4,4.82]].map(([z,y,x])=>[pos(s*x,y,z),weights(z)]),.36,rubber);
  }
}
