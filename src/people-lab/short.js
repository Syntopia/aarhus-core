import { vec, color, clamp } from './mesh.js';
import { sample, lock } from './layered.js';

// The close cuts share the scalp below the temples. Arch small sections
// over it in overlapping rows, following the skull to the hairline.
export function crop(m,o){
  const crew=o.cutName==='crew';
  const {scale,old}=o.body;
  const seed=5*o.asymmetry+3*o.shape;
  const head=m.rig.at('Head'), w=m.skin('Head');
  function point(u,t,extra){
    const arch=Math.sin(Math.PI*t);
    const edge=clamp(1.67*(1-u*u))*clamp(1.69*arch);
    const a=1.28*u+(.14*Math.sin(seed+3*t)+.06*Math.cos(8*u-7*t))*arch;
    const b=-1.34+t*(2.58-.074*old+.079*Math.sin(u*11+seed)-.21*u*u);
    const wave=.23*Math.cos(19*u+seed+8*t)+.12*Math.sin(16*t-u*5);
    const height=(crew?.63:1.03)-(o.body.f?0:.32);
    const lift=height*(1.03-.36*u*u+.74*wave)*(.73+.38*t)+extra;
    const r=1+(edge*(lift+.41)-.41)*.1;
    const c=r*Math.cos(a);
    return [8.14*scale*r*Math.sin(a),11.65+9.31*c*Math.cos(b),1.42+9.88*c*Math.sin(b)];
  }
  const n=14,rows=12,start=m.count();
  for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
    const u=i/n*2-1,t=j/rows;
    const p=vec(...point(u,t,0));
    const normal=vec(p.x,p.y-11.65,p.z-1.42).normalize();
    const shade=.84+.14*Math.cos(u*26+seed+7*t);
    const k=m.vertex(p.add(head),color(o.body.hair,shade),w,11.01+.98*i/n,.125+.872*t);
    (m.hairNormals??=[]).push([k,normal,.12]);
    if(i&&j)m.faces[2].push(k-n-2,k,k-n-1,k-n-2,k-1,k);
  }
  m.smoothLocks(start,n+1,1);
  const count=crew?7:11;
  for(let row=0;row<3;row++)for(let i=0;i<count;i++){
    const phase=i*2.399+seed+row*4.1;
    const u=(2*(i+.54+.28*Math.sin(phase))/count-1)*.84;
    const fine=i%5===1;
    const path=[];
    for(let k=0;k<=5;k++){
      const t=k*.2, arch=Math.sin(t*Math.PI);
      const drift=.061*Math.sin(seed)+.064*Math.sin(phase);
      const a=u+drift*t+.043*arch*Math.cos(phase);
      const b=(crew?.919:.946)+.046*Math.sin(phase)-row*.26-(1-t)*(crew?.238:.33);
      path.push(point(a,b,(crew?.34:.51)*arch-.48+.11*t+.03*Number(fine)-.37*u*u));
    }
    lock(m,o,path,(fine?32:12)+(i+row*5)%20,crew?1.69:1.88,.84+.15*Math.cos(phase),crew?5:6);
  }
}

// Each column is a comb stroke from the part to the ear or nape. The
// first turns under the fringe. The last joins both sides at the back.
const paths=[
  [[0,16.3,8.35],[1.41,15.98,9.12],[3.56,15.17,8.53],[5.3,14,7.36],[6.06,12.25,5.63],[6.32,10.8,4.87],[6.1,8.43,4.11]],
  [[0,17.1,9.57],[1.83,17.39,10.39],[4.12,16.35,9.69],[5.89,14.74,8.56],[6.99,13.07,6.43],[7.38,11.31,4.65],[6.74,8.91,3.8]],
  [[0,18.64,9.18],[2.26,19.05,9.62],[4.74,18.43,8.67],[6.33,16.64,7.47],[7.57,14.78,5.56],[8.04,12.57,3.57],[7,10.03,1.8]],
  [[0,20.56,6.78],[2.44,20.9,7.14],[4.9,20.21,6.32],[6.98,18.38,4.97],[8.19,15.94,3.45],[8.58,13.17,1.61],[7.24,10.09,.21]],
  [[0,21.81,3.91],[2.14,22.26,3.92],[4.88,21.09,3.32],[7.27,18.91,2.1],[8.67,15.92,.1],[8.54,12.53,-1.62],[6.67,9.11,-2.36]],
  [[0,22.2,.61],[2.76,22.26,.04],[5.36,20.45,-1.33],[7.64,17.28,-2.36],[8.26,14.04,-3.65],[7.61,10.84,-4.43],[5.37,7.14,-4.58]],
  [[0,21.7,-2.54],[3.17,20.81,-4.57],[5.79,18.35,-5.58],[6.72,15.19,-6.49],[6.89,11.4,-7.12],[5.74,7.65,-7.11],[3.33,4.59,-5.42]],
  [[0,21.01,-4.1],[2.25,19.36,-6.94],[3.99,16.56,-8.63],[4.34,12.67,-9.41],[4.01,8.78,-9.39],[3.06,5.49,-8.32],[2,2.3,-5.23]],
  [[0,20.7,-4.54],[0,18.9,-7.92],[0,15.77,-9.96],[0,11.81,-10.71],[0,7.89,-10.49],[0,4.93,-9.4],[0,2.15,-6.24]]
];

export function cropped(m,o){
  const w=m.skin('Head'),head=m.rig.at('Head');
  const f=o.body.f, name=o.cutName;
  const pixie=name==='pixie', surfer=name==='surfer', middle=name==='part'||surfer;
  const parted=!f&&(name==='part'||name==='sweep');
  const signPart=pixie?1:-1;
  const shift=middle?o.asymmetry*1.87+.56*o.tilt+.71*Math.sin(6*o.shape-1.6*o.tilt):signPart*((pixie?3.47:3.98)+.62*o.asymmetry+.44*o.shape);
  const rows=m.light?(f?13:10):16;
  const scale=o.body.scale*(f?1:1.04), z0=f?0:1.74;
  const wave=pixie?1.54:surfer?1.25:middle?1.16:.86;
  const seed=2.3*o.asymmetry+1.93*o.shape;
  m.fibreTint=o.body.hair;
  const fringe=middle&&!f?.5+.5*Math.sin(5.2*o.tilt-6.1*o.shape+1.7*o.brow):0;
  for(const s of [-1,1]){
    const over=middle?.52:s*shift<0?1:0;
    const start=m.count(),grid=[];
    for(let j=0;j<=rows;j++){
      const t=j/rows,arch=Math.sin(Math.PI*t),fall=clamp((t-.35)*1.6);
      const points=[];
      for(let i=0;i<=8;i++){
        const p=sample(paths[i],6*t);
        const side=clamp((8-i)*.51), front=clamp((5-i)*.25);
        const crest=Math.sin(Math.PI*clamp(t*1.52))*front;
        const split=clamp((6-i)*.36)*clamp(1-t*(over?1.4:1.88));
        const a=seed+i*1.39+t*5.2+s*.82;
        const brow=clamp(2.5-i)*arch;
        const lift=middle?.29:pixie?-.83:.12;
        p.x=s*p.x+shift*split;
        p.x+=s*side*arch*(.34*wave*Math.sin(a)-.61*over*front);
        p.y+=crest*(lift+.53*over+.28*Math.sin(i*2.39+seed));
        p.y+=front*(1-t)*(.66*o.body.old+.39*(1-f));
        p.y+=arch*side*.38*wave*Math.sin(a)-brow*over*(pixie?1.55:.54);
        p.y+=fall*side*(1-f)*1.29;
        p.z+=crest*(.31+over*.33)+arch*.33*wave*Math.cos(a)*side;
        p.z+=z0-.56*front*(1-f);
        p.z+=clamp(i-5)*fall*(1-f)*(pixie?.64:1.25);
        // Pull the smaller half tight at the temple and roll the
        // heavier section across the part, almost to the eyebrow.
        const rim=clamp(2-i);
        const tuck=(1-over)*front;
        const under=clamp((t-.34)*2.1);
        p.x-=s*(.55*tuck*arch+.32*fall*side);
        p.z-=.66*tuck*(1-fall)*clamp(t*6);
        p.z-=.51*rim*clamp(1.72-3.8*t);
        p.x+=s*.51*clamp(3-i)*clamp(1.5-Math.abs(t-.7)*7);
        p.z-=.56*front*under;
        if(!pixie){
          p.z-=.58*rim*clamp(1.22-t);
          // Bend the leading edge back into the temple. Stagger the
          // front sections so they do not finish in one heavy ridge.
          p.z-=(1-f)*rim*arch*(.35+.46*over);
          p.x+=s*(1-f)*rim*arch*.42;
          p.y+=(1-f)*brow*(.29+.33*Math.cos(a));
          p.y-=(middle?.91:1.04)*arch*front;
          p.y-=.57*front*clamp(3-i)*split;
        }else{
          p.z-=split*.56;
          p.y-=rim*over*((.67+.12*Math.sin(t*7))*clamp(t*5)+.36*arch);
          p.y+=arch*(.36*front+.59*tuck);
          p.z+=over*arch*(.64*rim-.21*front);
          p.x+=s*.33*Math.cos(i*2.7+t*4.4)*side*arch;
        }
        if(!f&&middle){
          const bend=clamp(4-i)*Math.sin(Math.PI*clamp(1.87*t));
          const curl=.44*Math.cos(seed*2.7+1.6*i+s);
          p.y+=bend*(.54+curl)-1.17*front*split;
          p.y-=rim*arch*(.65+.51*Math.sin(seed*3.1+s)+.37*fringe);
          p.y+=rim*arch*(.36*Math.cos(21*t+s+seed)+.26*Math.sin(17*t+seed*3));
          p.z-=.46*rim*clamp((t-.53)*3.1);
          p.z+=front*arch*(.6+curl)+rim*split*.91;
          p.x+=s*.51*bend;
          // Roll one side of the part over the other. The bias
          // vanishes at the shared root and past the ear.
          const sweep=clamp(4.5-i)*Math.sin(Math.PI*clamp(t*1.91));
          p.x+=sweep*(.84*o.asymmetry-.53*o.brow);
          p.y+=sweep*(s*.38*Math.cos(seed*2.7)+.42*Math.sin(2.4*i+seed));
          // Carry the weight towards one temple. Neighbouring rows
          // roll at different heights as they meet the close crop.
          const sidePart=clamp(3-i)*clamp(t*5)*clamp((.88-t)*3.1);
          p.x+=sweep*.46*Math.cos(seed*2.41);
          p.x-=sidePart*s*.38;
          p.z-=sidePart*under*.47;
          p.y+=sidePart*(.53*Math.sin(6.7*t+seed*3.1+s)-.14);
          p.y+=sweep*front*(.38*Math.cos(a)-.34);
          p.z+=sweep*front*.32*Math.sin(a+1.1);
        }
        if(surfer){
          // Keep the part and the turn over the brow. Carry the last
          // third around the ears, ending in loose waves at the nape.
          const drop=clamp((t-.52)*2.1);
          const curl=Math.sin(t*13+i*.7+seed+s);
          p.y-=drop*(3.74*side+1.2*front+.74*curl*side);
          const root=clamp(2-i)*clamp(1.47-t*3);
          p.y-=front*arch*.81+1.03*root;
          p.z-=front*.79*arch+.74*root;
          p.y+=drop*drop*(front*1.47+.61*side*Math.cos(i*1.7));
          p.x+=s*side*drop*(1.65+.74*curl-.71*drop);
          p.z+=drop*(front*.54-(1-front)*1.54+.71*side*Math.cos(a));
          p.x-=s*front*drop*drop*.62;
          p.z-=front*drop*drop*.59;
        }
        if(parted){
          // A shallow wandering part, with a different roll on each bank.
          // Keep the shared root and centre of the nape continuous.
          const root=clamp(1-4*t)*clamp((7-i)*.37);
          const roll=Math.sin(Math.PI*clamp(t*(1.68+.21*Math.cos(seed+i))))*side;
          p.x+=root*.58*Math.sin(seed+1.52*i);
          p.y-=root*(.49+.18*front);
          p.y+=roll*(.33*Math.sin(i*2.35+s+seed)+.28*over);
          p.x+=s*roll*(.34*Math.cos(1.7*i+seed+s)-.43*front);
          // Vary the length and direction across the forehead instead of
          // turning the entire leading edge over in a single sheet.
          const lip=clamp(3-i)*arch;
          p.y-=lip*(.64+.58*Math.sin(t*7+seed*3+s)+.49*over);
          p.z-=front*(.32+.36*over)+lip*.35*Math.cos(5*t+s+seed);
          // Round the turn above the brow, where a flat leading panel
          // meets the crown. The lip can still sweep across the face.
          const radius=Math.hypot(p.x/9.07,(p.y-11.42)/10.28,(p.z-z0)/10.34);
          const arc=clamp((p.y-13)*.29)*clamp((p.z-4)*.21)*.72;
          p.z-=(p.z-z0)*(radius-1)*arc;
          p.y-=(p.y-11.42)*(radius-1)*arc;
          // Leave room for the forehead underneath the long side.
          if(!middle&&over&&(i===1||i===2)){
            const browRoll=Math.sin(Math.PI*clamp(1.48*t));
            p.z+=browRoll*(i===1?1.31:.87);
            p.y+=browRoll*.28;
          }
          p.x-=s*arch*side*clamp((t-.35)*4)*.43;
        }
        if(!f&&!surfer){
          // Turn the section that hangs above the ear into the temple.
          // Otherwise its front corner sticks out like a pointed flap.
          const temple=clamp((t-.43)*3.25)*clamp((4-i)*.51);
          p.x-=s*temple*(1.17-.31*over);
          p.z-=temple*.48;
          const crown=clamp((p.y-12)*.15);
          p.y-=crown*(.68+.21*Math.sin(seed))+(middle?.12:.56)*front*split;
        }
        // Turn the cut edge into the scalp instead of leaving a shelf
        // over the nape. Keep the two halves together at the centre.
        const back=clamp((i-4)*.43)*fall*fall;
        p.z+=back*(surfer?1.52:2.08);
        p.x-=s*back*side*1.09;
        p.x*=scale;
        points.push(p);
      }
      // Smooth across the comb as well as along it. Sample all the
      // overlaying locks from this same surface.
      if(parted){
        let prev=points[0];
        for(let i=1;i<8;i++){
          const here=points[i];
          points[i]=here.clone().lerp(prev.clone().lerp(points[i+1],.5),i<4?.53:.31);
          prev=here;
        }
      }
      for(const [i,p] of points.entries()){
        const a=seed+i*1.39+t*5.2+s*.82;
        const normal=vec(p.x,p.y-11,p.z-z0).normalize();
        const shade=(.67+.19*Math.sin(a))*(.78+.29*arch);
        const k=m.vertex(p.clone().add(head),color(0xffffff,shade),w,11.009+.121*i,(s<0?3.062:2.062)+.931*t);
        (m.hairNormals??=[]).push([k,normal,parted?.24:.085]);
        if(i&&j){
          if(s<0)m.faces[2].push(k-10,k-9,k,k-10,k,k-1);
          else m.faces[2].push(k-10,k,k-9,k-10,k-1,k);
        }
      }
      grid.push(points);
    }
    m.comb(start,9,1);
    const compact=m.light&&!f;
    const lanes=compact?[1.21,2.12,3.31,4.64,6.19,1.77,3.83]:
      [1.22,1.88,2.48,3.09,3.78,4.42,5.15,5.86,6.74,7.48,1.42,2.71,4.87,6.56];
    for(const [i,lane] of lanes.entries()){
      const fine=i>=lanes.length-(compact?2:4);
      const phase=2.41*i+seed+s;
      const front=clamp(3.43-lane),path=[];
      const width=fine?1.32:3.11;
      for(let j=0;j<=rows;j++){
        const t=j/rows, arch=Math.sin(Math.PI*t);
        const drift=.35*Math.sin(phase+t*7)*wave*arch;
        const u=Math.min(7.999,lane+drift+(.67*over-.41)*front*(1-t));
        const col=Math.floor(u);
        const p=grid[j][col].clone().lerp(grid[j][col+1],u-col);
        const normal=vec(p.x,p.y-11,p.z-z0).normalize();
        const lift=(fine?.62:.58)+.16*Math.sin(phase+t*6)+(!f&&middle?.08:0);
        p.addScaledVector(normal,arch**.7*lift-.57-.37*(1-clamp(t*7)));
        p.y-=front*over*t*(pixie?.74:.79);
        p.z-=front*arch*(pixie?.36:surfer?.53:.22);
        if(!f&&i===0){
          p.z-=arch*.62;
          p.y+=arch*.54;
        }
        p.z-=front*(1-over)*.42;
        p.x+=s*.19*wave*Math.sin(phase+9*t);
        p.x-=s*.29*clamp((t-.58)*4)*front;
        p.z+=front*arch*(.18+.31*Math.cos(phase));
        if(pixie){
          p.y+=front*arch*(-.67+.55*Math.cos(phase+7*t))*over;
          p.addScaledVector(normal,front*over*arch*(.13+.23*Math.cos(phase+t*7)));
          p.z+=front*arch*(.18+.24*Math.sin(phase+t*8));
        }else{
          p.z-=.43*front*arch;
          if(!f){
            const rim=clamp(2.48-lane)*arch*clamp((.59-t)*6);
            p.y-=rim*(.33+.31*Math.sin(phase));
            // Tuck the free edge into the side part. Otherwise the
            // first lock hangs clear of the lowered hairline in profile.
            p.z+=rim*((middle?.58:-.53)+.32*Math.cos(phase));
            p.x+=s*rim*(.33+.31*Math.cos(t*9+phase));
            const end=front*clamp((t-.41)*4);
            p.y+=end*(middle?.73:.24);
            p.z-=end*(middle?1.13:.79);
            if(middle&&i===0){
              p.y+=arch*(.58+.21*wave);
              p.z-=arch*(.76+.18*wave);
            }
            p.x-=s*end*.47;
          }
          p.z+=.69*t*clamp(lane-4.8);
        }
        if(parted){
          // A few sections break the silhouette between the root and
          // temple. Bed each end under the short sides.
          const roll=Math.sin(Math.PI*clamp(t*(1.27+.11*Math.cos(phase))));
          const rise=.29+.18*Math.cos(phase+9*t);
          p.addScaledVector(normal,roll*rise-.29);
          p.y-=front*roll*(.55+.47*Math.sin(phase+t*4));
          p.x+=s*roll*.31*Math.cos(phase+t*7);
        }
        path.push(p.toArray());
      }
      lock(m,o,path,(fine?32:12)+i,width,.72+.17*Math.cos(phase),m.light?(f?11:10):16);
    }
    if(!f&&middle){
      // Follow the surface from the part to the temple. Start and end
      // below the shell so the tips cannot hang in front of the eye.
      for(let j=0;j<6;j++){
        const a=seed*2+s*1.8+2.38*j, d=(j+.37)/6;
        const path=[];
        for(let k=0;k<=7;k++){
          const t=k/7,arch=Math.sin(Math.PI*t);
          const r=t*rows*(.49+.31*d+.053*Math.cos(a)),y=Math.floor(r);
          const lane=1.34+2.54*d+arch*(.21*Math.cos(a+4*t)-.09);
          const i=Math.floor(lane);
          const at=j=>grid[j][i].clone().lerp(grid[j][i+1],lane-i);
          const p=at(y).lerp(at(y+1),r-y);
          const n=vec(p.x,p.y-11,p.z-z0).normalize();
          const wave=Math.sin(a+6.01*t);
          p.addScaledVector(n,arch*(.88+.34*wave)-.72);
          p.y-=arch*(.61+.28*Math.sin(a)-.86*d+.34*fringe);
          p.x+=arch*s*(.59*wave-.43);
          p.z+=arch*(.46+.21*Math.cos(8*t+a))-.67*t;
          p.addScaledVector(n,-(.37+.62*clamp(2-j))*arch);
          path.push(p.toArray());
        }
        lock(m,o,path,j===4?33:19+j,j===4?.84:2.14,.71+.12*Math.cos(a),7);
      }
    }
    if(pixie&&over&&f){
      // A broken fringe curves down across the brow.
      for(let j=0;j<4;j++){
        const d=j*.47;
        const fringe=[[shift-1.42,19.65+d,6.21],[shift-.25,18.64+d,8.35],[1.13,17.22+d,9.45],
          [-1.56,15.11+d,10.23],[-3.61,15.16+d,10.07],[-5.74,13.89+d,8.21],[-6.59,12.31+d,5.32]];
        const path=fringe.map(([x,y,z],k)=>[(x+.53*Math.cos(k*.76+j*2.35))*scale,
          y+.31*Math.sin(k*1.9+j*2.43),z-.43*d+.117*Math.sin(k+j)-.69*Math.sin(Math.PI*k/6)]);
        lock(m,o,path,j===3?35:25+j,2.01,.74+.1*d,16);
      }
    }
  }
}
