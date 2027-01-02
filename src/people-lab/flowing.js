import { vec, mix, clamp, color } from './mesh.js';
import { sample, drapeWeight } from './layered.js';

// Length below the jaw, wave amplitude, part offset and side volume.
const cuts={
  long:[23,1.26,-1.83,1],straight:[23,.21,-.52,.94],beach:[16,1.66,1.47,1.02],
  shoulder:[10,.84,2.24,1.01],curtain:[18,1.38,.13,1.04],
  bob:[2.9,1.08,1.56,1.02],lob:[10,.69,-1.51,1.01],
  page:[4.3,.24,.1,.97],tucked:[2.12,.69,-1.83,.96]
};
// Curves from the parting, across the skull and down the back. The two
// halves meet along the last curve. The section ahead of each ear is
// independent, so it can fall over the collar without spanning the neck.
const fall=[
  [[0,15.8,8.52],[2,15.61,8.41],[4.54,14.23,7.36],[6.02,11.31,5.27],[6.57,6,3.8],[6.38,1.3,1.55],[7,-5,-4],[7.74,-11,-8.8],[8.2,-17,-10.25],[8.5,-23,-10.59]],
  [[0,16.76,9.78],[2.68,17.4,10.22],[5.8,15.46,9.61],[7.32,11.33,7.14],[7.9,6.45,5.2],[8.77,1.4,1.88],[9.92,-5,-4.55],[10.61,-11,-8.71],[11.43,-17,-10.25],[11.75,-23,-10.5]],
  [[0,18.55,9.73],[3.17,19.01,10.62],[6.44,17.52,9.15],[8.6,13.09,6.49],[9.51,7.7,4.2],[10.41,1.73,1.12],[11.77,-4.62,-3.96],[12.78,-11,-8.24],[13.17,-17,-9.41],[13.49,-23,-10]],
  [[0,20.22,8.16],[3.6,20.93,8.13],[7.43,18.92,6.67],[9.42,14.19,3.46],[10.4,8.6,1.06],[11.52,2,-1.7],[12.74,-4.42,-5.24],[13.3,-11,-9.47],[13.2,-17,-10.94],[13.6,-23,-11.6]],
  [[0,21.92,5.68],[3.84,22.07,5.07],[7.49,19.9,2.4],[9.34,14.8,-1.05],[10.08,9,-3.56],[10.49,2.22,-5.83],[11.33,-4.34,-8.31],[11.58,-11,-11.12],[11.66,-17,-12.63],[11.14,-23,-12.96]],
  [[0,22.37,3.04],[3.49,22.48,1.67],[6.41,20,-1.55],[7.98,15.36,-5],[8.35,9.27,-7.42],[8.26,2.64,-9.32],[8.25,-4.27,-11.35],[8.74,-11,-12.71],[8.93,-17,-13.93],[9.28,-23,-14.5]],
  [[0,22.23,.56],[1.81,21.95,-1.6],[3.89,19.55,-5.7],[4.74,15.17,-8.94],[4.99,9.15,-10.57],[4.95,2.81,-11.62],[4.69,-4.28,-12.58],[4.67,-11,-13.59],[4.73,-17,-14.27],[5.43,-23,-14.81]],
  [[0,21.92,-1.32],[0,21.12,-4.66],[0,18.68,-8.1],[0,14.72,-10.54],[0,8.83,-11.97],[0,2.8,-12.3],[0,-4.25,-13.15],[0,-11,-14.32],[0,-17,-14.92],[0,-23,-15.08]]
];

export function flowing(m,o){
  const [length,wave,part,width]=cuts[o.cutName];
  const head=m.rig.at('Head'), {hair,scale}=o.body;
  m.fibreTint=hair;
  const split=part+1.46*o.shape+1.76*o.asymmetry;
  const beach=o.cutName==='beach',curtain=o.cutName==='curtain';
  const lob=o.cutName==='lob',straight=o.cutName==='straight';
  const short=length<=10,bob=length<6;
  const tucked=o.cutName==='tucked',page=o.cutName==='page';
  const extension=(beach?1.12:curtain?3.11:length>20?3.7:lob?3.16:.75)+1.85*o.tilt;
  const phase=3.14*o.asymmetry+1.81*o.shape+.96*o.tilt;
  const fullness=width+.04*Math.cos(phase*2)+(beach?.082:curtain?.019:straight?-.029:0);
  const height=(beach?.41:curtain?.31:straight?-.32:lob?.21:short?-.36:.11)+.34*Math.sin(phase*1.72);
  const heavy=o.asymmetry+.45*o.shape;
  const compact=m.light&&!o.body.f;
  const rows=(bob?14:17)+(compact?-2:o.portrait?13:m.light?0:4);
  for(const s of [-1,1]){
    const over=split*s<0;
    const front=!short&&(beach?over:s===(heavy>0?1:-1));
    const reach=front?(beach?1.13:curtain?1.38:straight?1.04:1.19):1;
    const seed=phase+1.92*s;
    // The part is shared by the cap and every framing lock. The central
    // curve down the back uses the same phase from both sides.
    function shape(i,t){
      const f=(bob?6:9)*t, p=sample(fall[i],f);
      const root=(1-clamp(f*.36))**1.49,side=clamp(7-i),rim=clamp(4-i);
      const a=s*(7-i), angle=phase+a*1.27;
      const crest=Math.sin(Math.PI*clamp(f*.32))*side;
      const drape=clamp((f-2)*.34);
      const down=clamp((f-4)/5);
      const turn=down*down;
      p.x*=s*mix(1,fullness,clamp(f*.72))*scale;
      p.x+=s*side*over*clamp(f*.57)*clamp((8-f)*.32)*(curtain?.74:.38);
      p.x+=root*(split+.33*Math.sin(i*1.81+phase))*clamp((7-i)*.37);
      p.y+=crest*(.41+.28*Math.sin(angle)+rim*(over?.36:-.06));
      p.y+=root*rim*.21;
      // Give the two sides different root angles and a shallow seam.
      const rise=clamp((5.8-i)*.54);
      const roll=Math.sin(Math.PI*clamp(f*.64))*rise;
      p.y+=roll*(over?.58:.19);
      p.z+=roll*(over?.34:.24);
      p.y+=side*root*(.25*Math.sin(i*2.35+phase)+.17*rise);
      p.x+=s*rise*clamp(1.7-f)*clamp(f*1.41)*(over?-.33:.25);
      // Raise the roots off the scalp, leaving a narrow furrow in
      // between. Each side leans its own way over the shared part.
      const crestRoll=Math.sin(3.14*clamp(f*.47))*rise;
      p.y+=crestRoll*(.17+.27*over+.18*Math.cos(seed+i))-.24*root*side;
      p.z+=crestRoll*(.12+.35*Math.cos(seed+i*1.67));
      p.x+=s*crestRoll*(over?-.34:.41);
      p.y+=crest*((height+.56*over-.71)*rise-.56*clamp((i-3)*.51));
      // A low part rolls over earlier on the smaller side.
      p.x+=s*rise*clamp(f*.86)*clamp((3.1-f)*.61)*(over?-.65:.53);
      p.y-=crest*rim*(over?.04:.58);
      p.z+=rise*clamp(1.37-.49*f)*(.31+.14*Math.cos(1.91*i));
      p.y+=crest*rise*(.42+.37*Math.sin(seed+2.17*i));
      p.x+=s*.51*crest*rise*Math.cos(seed+i*1.73);
      p.x+=s*crest*rise*(over?-.54:.35);
      p.y+=crest*(.14+.33*over)*clamp(i-1);
      p.z+=crest*rim*(over?.11:-.38)-root*rim*.68;
      p.y-=rim*crest*(curtain?2.16:beach?1.31:straight?1.16:lob?.83:short?1.02:.44);
      if(over){
        p.x-=s*crest*rim*(.81+.45*Math.sin(seed));
        p.z+=crest*rim*.76;
      }
      p.z+=rim*crest*(curtain?.63:beach?.23:straight?-.27:.1);
      const ear=clamp((f-1.6)*.51)*clamp((7-f)*.44);
      p.x+=s*ear*rim*(curtain?.48:straight?-.29:.17);
      p.z+=ear*rim*(lob?1.03:short?-.79:.26);
      p.z+=ear*rim*(front?1.03:-.16);
      if(bob){
        const lower=clamp((f-3)/3),turn=lower*lower;
        const behind=clamp((i-1)*.34);
        const under=tucked?2.16:page?1.14:1.77;
        p.y+=turn*(4.4-length+(tucked?1.86:.72)*behind+.39*Math.sin(angle));
        p.z+=lower*rim*(3.67+.94*lower)+(behind*under+2.74*rim)*turn;
        p.z+=turn*behind*2.88;
        p.x-=side*s*turn*(2.21+under);
        p.x+=s*side*lower*(.63+.37*Math.sin(phase));
        if(tucked&&!over)p.z-=lower*rim*2.24;
      }else{
        p.y+=down*(23-length-extension)+turn*(1.18*Math.cos(angle*2.7)+1.08*Math.sin(angle));
        const shoulder=clamp((f-3)*.51)*clamp((8-f)*.57);
        p.z+=shoulder*(1.07*side+rim*1.6);
        p.x-=side*s*shoulder*(.72+1.12*rim);
        p.z+=down*(23-length)*(.1+.24*rim);
        p.x-=side*s*down*(23-length)*.16;
        // The short styles roll inwards and turn under behind the jaw.
        if(short){
          p.x-=side*s*turn*(lob?.68:1.74);
          p.z+=turn*(3.38+rim*2.94);
          p.z+=down*1.12*side;
        }
      }
      const amp=wave*drape*((beach?1.18:tucked?.43:.82)+.23*Math.sin(2.42*angle));
      const theta=(beach?.387:.296)*p.y+.71*a+phase;
      p.x+=amp*(.76*Math.sin(theta)+.4*Math.cos(1.34*theta+.53*a));
      p.z+=amp*(.66*Math.cos(theta)+.24*Math.sin(theta*1.52-1.42*a));
      // Let the surface wind around the neck. Shift both back edges
      // together so a turn never pulls the seam apart.
      const back=clamp((i-3)*.42), spring=clamp((f-1.6)*.43);
      p.x+=back*spring*(.66*Math.sin(.24*p.y+phase)+.43*Math.cos(.34*p.y+angle*.72));
      p.z-=back*spring*(.64*Math.cos(.25*p.y+angle*1.32)+.41*Math.sin(.21*p.y+phase+a));
      p.y+=drape*.61*Math.cos(angle+f*.46);
      if(!short){
        // Keep a gentle inward bias as the neck tilts back. Spread
        // neighbouring ends over the shoulders at different lengths.
        p.z+=turn*(1.9+1.39*rim);
        p.x+=s*side*turn*(.28+wave*.84-.58*rim);
        p.y+=turn*(1.41*Math.cos(angle+phase)+.61*Math.sin(a*2.9));
        p.z+=turn*(.68+.98*wave)*Math.cos(1.42*angle+phase);
        // Round the crest along the part. Keep neighbouring widths
        // independent below the temple, where the waves separate.
        const ridge=clamp((i-1)*.52)*clamp((7-i)*.54);
        const lift=ridge*clamp(2.4-f);
        p.y+=lift*(.38*Math.sin(3.21*f)-.13-.45*over-.15*root);
        p.x+=s*lift*(.46+.33*Math.sin(1.7*i+phase))*clamp(2*f);
        const flow=clamp((f-1.6)*.51)*side;
        p.x+=s*flow*(.49+.48*wave*Math.sin(.318*p.y+phase+a*.51));
        p.z+=flow*rim*(.69+.42*wave*Math.cos(.32*p.y+phase+a*.53));
      }
      return p;
    }
    const point=vec();
    function emit(local,tone,u,t,i,j,n){
      const p=point.copy(local);
      if(!o.body.f){
        p.x*=1.044;
        p.z+=1.57*clamp((p.y+5)*.11);
        p.y+=.36*clamp(p.y*.08);
      }
      // Gather the rear layers inside the opening of a raised hood.
      // Keep the sections in front of the shoulders free.
      if(o.style==='hoodie'){
        const tuck=clamp((5-p.y)/11)*clamp((3-p.z)*.18);
        p.x*=1-.37*tuck;
        p.z+=tuck*clamp((-p.z-6)*.18)*3.1;
        p.y+=tuck*Math.max(0,-p.y-9)*.58;
      }
      const w=drapeWeight(m,p.y);
      const outward=vec(p.x,Math.max(0,p.y-10)*.89,p.z-.6).normalize();
      const k=m.vertex(p.add(head),color(0xffffff,tone),w,u,t+2);
      (m.hairNormals??=[]).push([k,outward,n===1?.06:i===7?.03:.17]);
      if(!i||!j)return;
      const a=k-n-2,b=k-n-1,c=k-1;
      if(s<0)m.faces[2].push(a,b,k,a,k,c);
      else m.faces[2].push(a,k,b,a,c,k);
    }
    // Spend a little more of the existing grid on the curved crown.
    const grid=Array.from({length:rows+1},(_,j)=>{
      const t=j/rows;
      return fall.map((_,i)=>shape(i,t-.037*Math.sin(t*Math.PI)));
    });
    // Smooth before sampling the loose layers. Otherwise they would
    // bridge across bends on the rounded surface, leaving visible gaps.
    const prev=vec(),saved=vec();
    for(let n=0;n<2;n++)for(let i=0;i<8;i++){
      prev.copy(grid[0][i]);
      for(let j=1;j<rows;j++){
        const p=grid[j][i];
        saved.copy(p);
        p.lerp(prev.lerp(grid[j+1][i],.5),j<5?.38:.47);
        prev.copy(saved);
      }
    }
    // Ease the long diagonal between adjacent sections. Leave the
    // part and the two edges pinned so their seam stays closed.
    if(!short)for(let j=0;j<=rows;j++){
      const row=grid[j];
      prev.copy(row[0]);
      for(let i=1;i<7;i++){
        saved.copy(row[i]);
        row[i].lerp(prev.lerp(row[i+1],.5),j<4?.31:.185);
        prev.copy(saved);
      }
    }
    for(const row of grid)for(const p of row){
      // A low-resolution row may have one flat segment across the
      // crown. Round it over the skull without filling in the part.
      const k=clamp((p.y-14)*.183);
      const x=p.x/(10.36*scale),z=(p.z-1.11)/11.48;
      const y=11.6+10.93*Math.sqrt(Math.max(.07,1-x*x-z*z));
      p.y+=k*(y-p.y)*(short?.29:.45);
    }
    const cap=m.count();
    for(let j=0;j<=rows;j++){
      const t=j/rows;
      for(let i=0;i<8;i++){
        const tone=(.65+.17*Math.sin(i*2.34+seed+4*t))*(.32+.68*clamp(i*.69));
        emit(grid[j][i],tone,11.006+.14*i,(s<0?1.017:.017)+t*.978,i,j,7);
      }
    }
    m.comb(cap,8,0);
    // A broad section springs away from the part, drops forward of
    // the cheek and turns around the shoulder on the shorter side.
    function guide(a,t){
      const x=Math.floor(a),r=t*rows,y=Math.min(rows-1,Math.floor(r));
      const at=row=>grid[row][x].clone().lerp(grid[row][x+1],a-x);
      return at(y).lerp(at(y+1),r-y);
    }
    const d=s*split,off=Number(!over);
    const edge=[
      [d,16.81,8.57],
      [d*.71+2.55,17.92-.63*curtain,9.81-.56*off],
      [5.21,16.54-1.08*curtain,10.22-.81*off],
      [7.21,13.29,8.61-1.03*off],
      [7.79,8.53,6.83-1.2*off],
      [8.68,3.84,front?5.18:5.48],
      [9.05,-1.25,front?4.82:2.33],
      [front?9.51:10.72,-6,front?5.95:-3.86],
      [front?10.33:11.32,-12,front?9.34:-8.21],
      [front?10.67:12.07,-17.5,front?13.43:-10.73],
      [front?11.55:12.62,-23,front?17.21:-11.59]
    ];
    function frame(t,u,layer){
      const f=t*(bob?6.48:10), p=sample(edge,f);
      const roll=clamp((f-1)*.52),wind=clamp((f-1.33)*.49);
      const drop=clamp((f-5)*.2);
      const theta=p.y*(beach?.396:.327)+seed+.86*u+1.65*layer;
      const span=reach*(1-.23*drop*drop)*(1.62+roll*(front?1.57:.51)+.33*Math.sin(seed+t*11));
      const shift=u*span*clamp(.19+f*.79);
      p.y+=drop*(23-length-extension)+wind*.58*Math.sin(seed+u);
      p.x+=wave*wind*(.74*Math.sin(theta)+.36*Math.sin(1.38*theta+seed));
      p.z+=wave*wind*(front?.49:.71)*Math.cos(theta);
      p.y+=shift*(1-roll)+.34*wind*Math.sin(theta);
      p.x+=roll*.29*Math.sin(.48*p.y+phase+u);
      p.x+=shift*roll*(1-.29*Math.sin(3.14*roll));
      p.x+=roll*(reach-1);
      if(front){
        const wrap=clamp((f-2)*.61)*clamp((9-f)*.47);
        p.x-=wrap*shift*.26;
        p.z-=wrap*shift*(.62-.39*drop);
        p.z+=drop*extension*.27;
      }
      p.z+=shift*(.37-.91*roll)+.59*(1-u*u)+layer*.37;
      if(front){
        const edge=wind*clamp((f-3)*.34);
        const turn=.9*Math.sin(1.34*seed+.81*f);
        p.z+=edge*((.29*turn-.16)*shift-.8*u*u+wave*.42*Math.sin(1.34*theta+.6*layer));
        p.x+=edge*(.24*shift*turn+.57*Math.sin(1.33*f+seed)-.57*drop);
        p.z+=wind*clamp((8-f)*.48)*.93;
        p.x-=drop*drop*(straight?.52:.7);
        p.y+=drop*drop*(u*u*1.24+.84*Math.cos(2.84*u+phase+layer));
        p.x+=edge*(.63*wave*Math.sin(.39*p.y+.87*seed+.72*u)-.14*u);
        p.z-=drop*drop*(straight?1.43:beach?.37:1.75);
      }
      p.z-=front?drop*(23-length)*.62+Number(o.straps)*drop*1.56:0;
      if(front)p.z-=clamp((f-5)*.49)*clamp((9-f)*.5)*.63;
      p.x+=drop*drop*(.36+.84*Math.sin(seed));
      if(bob){
        const end=clamp((f-4.1)*.42);
        p.y-=drop*(23-length-extension)+end*(length-2.73);
        p.z+=end*(4.98-1.11*off*tucked);
        p.x-=end*(1.62+.58*off);
      }else if(short){
        p.x-=drop*(lob?2.54:4.83);
        p.z+=drop*(lob?2.87:5.82);
        p.y-=drop*(.88+.67*u+.52*Math.cos(2.45*u+phase));
      }
      p.z-=1.61*clamp(1.12-f*.63);
      p.x*=s*scale;
      // Track the same crest all the way from the part. Losing
      // contact here produces a bright cut edge across the hairline.
      if(f<4.4){
        const lane=Math.max(.32,1.44+.93*u+.27*Math.cos(theta));
        const top=guide(lane,t*.95);
        const dir=vec(top.x,top.y-10,top.z).normalize();
        top.addScaledVector(dir,.47*Math.sin(7*t)-.19+layer*.44);
        p.lerp(top,clamp((4.4-f)*.38));
        p.y-=over*clamp(f)*roll*(4.4-f)*.47*(beach?1.9:1);
      }
      return p;
    }
    const start=m.count();
    const steps=compact?(bob?12:17):(bob?16:22)+(o.portrait?10:m.light?0:5);
    for(let j=0;j<=steps;j++)for(let i=0;i<=2;i++){
      const t=j/steps;
      emit(frame(t,i-1,0),[.47,.73,.63][i],11.003+.493*i,2.053+.944*t,i,j,2);
    }
    m.comb(start,3,3);
    // A pair of overlapping locks turn out of the part. The leading
    // edge continues across the temple rather than ending on the brow.
    if(!compact)for(let n=0;n<2;n++){
      const first=m.count(),angle=seed+n*2.7;
      for(let j=0;j<=12;j++){
        const t=j/12,away=Math.sin(Math.PI*t);
        for(let i=0;i<2;i++){
          const lane=1.55+n*1.38+.43*Math.cos(angle+6*t)+(1.13-.32*t)*(i-.5);
          const p=guide(lane,t*(.49+.08*n));
          const out=vec(p.x,p.y-10,p.z).normalize();
          // Keep the lifted edge close on the shorter side of the
          // part, especially where there is no long lock underneath.
          const lift=away*(.36+.11*over+.19*Math.sin(t*7+angle))-.38;
          p.addScaledVector(out,lift);
          p.x+=s*away*(.49*Math.sin(6.6*t+angle)-.36-.38*over);
          p.y+=away*(.34*Math.cos(8*t+angle)-.37-.58*over+.67*n);
          // The leading section used to bow into a loop over bare
          // forehead. Lay its inner edge back against the part.
          p.z+=away*(n?.09:-.78-.38*over);
          emit(p,.78+.29*Math.cos(angle),22.02+n+.96*i,t,i,j,1);
        }
      }
      m.comb(first,2,1);
    }
    // Stagger the peaks and tips. Close-up details share the scalp
    // draw, and the distant mesh only needs the two surfaces above.
    function lock(i,lane,from,to,n,width,lift,tone,thin=false){
      const first=m.count(),angle=seed+i*2.399;
      for(let j=0;j<=n;j++){
        const t=j/n,r=mix(from,to,t);
        const arch=Math.sin(Math.PI*t), roll=clamp((r-.21)*4);
        const phase=angle+r*11.52;
        for(let k=0;k<2;k++){
          const u=(k-.5)*width*(1-.41*t*t);
          let p;
          if(lane<0){
            const fold=clamp(t*4);
            p=frame(r,u+.36*Math.sin(phase)+(i===9?.76*fold:0),i===9?-1.16:.83);
            if(i===9){
              // A partly turned-under return gives the thin near
              // section some depth when seen in profile.
              const tip=fold*clamp((r-.21)*3.1);
              p.z-=1.1*(1-fold)+tip*(1.23+1.03*u+.51*Math.sin(14*r+seed));
              p.x-=s*tip*(.4+1.56*u);
            }
          }
          else{
            const a=Math.max(0,Math.min(6.999,lane+u+.3*Math.sin(phase)));
            p=guide(a,r);
          }
          const normal=vec(p.x,Math.max(0,p.y-10),p.z-1).normalize();
          const height=lift*(.54+.32*Math.cos(phase+2))*arch-.49*(1-clamp(t*6));
          // A separate framing lock crosses the forehead. Keep its
          // return behind the hairline until it clears the temple.
          if(lane<0)p.z-=clamp((.36-r)*6)*.94;
          if(lane>0&&!thin)p.addScaledVector(normal,-clamp((.57-t)*3)*.56);
          p.addScaledVector(normal,height);
          if(thin)p.addScaledVector(normal,-.59*(1-clamp(t*3))-.49*clamp(t*4-3));
          p.x+=wave*roll*(.77-.18*thin)*Math.cos(1.43*phase);
          if(short)p.x-=s*roll*t*t*(lane<0?1.1:.38);
          p.z+=wave*roll*(lane<0?.58:.76)*Math.sin(1.24*phase);
          if(!short&&(i===1||i===3||i===7||i===8)){
            // Helical sections cross over their neighbours on the
            // way down. Anchor at the temple and relax towards the hem.
            const curl=clamp((r-.24)*3.47)*clamp((1.11-r)*3.14);
            const theta=seed+1.51*i+r*(10+1.93*wave)+u*.76;
            const size=curl*(.67+.68*wave)*(front?.76:.44);
            p.x+=s*size*(.27+.79*Math.sin(theta));
            p.z+=size*(.46+.76*Math.cos(theta));
          }
          p.y+=t*t*(.81+1.61*Math.cos(2.34*angle))*(bob?.48:1);
          if(!thin)p.addScaledVector(normal,-clamp((.36-t)*5)*.24);
          emit(p,tone,(thin?32:12)+i+.016+.968*k,t,k,j,1);
        }
      }
      m.comb(first,2,lane<0?4:3);
    }
    lock(0,-1,.01,1,compact?18:bob?17:25,1.48,.58,1.14);
    lock(1,short?1.41:1.75,.02,short?.69:.95,compact?14:15,short?1.18:1.32,.79,1.11);
    lock(2,2.57,.01,.87,compact?14:15,1.31,.86,.83);
    if(!compact||!page)lock(5,4.11,.007,.38,10,1.31,.51,.89);
    lock(6,3.54,.006,.42,compact?10:12,1.17,.73,.84,true);
    if(compact)continue;
    lock(3,short?3.72:3.26,.05,1,14,1.44,1.06,.89);
    lock(4,5.81,.01,.98,13,1.83,1.38,.91);
    lock(7,-1,.16,.81,10,1.27,.45,1,true);
    if(!page)lock(8,3.17,.47,1,8,1.13,.79,.94,true);
    if(bob&&!page){
      lock(12,2.88,.17,1,15,1.37,1.06,.76);
      lock(13,5.15,.25,1,13,1.39,.84,.59);
    }
    if(front)lock(9,-1,.09,.97,15,1.65,.42,.81);
    if(o.portrait)for(let j=0;j<16;j++){
      const lane=j%5===0?-1:1.01+(j*2.381)%5.68;
      const start=.02+.17*Math.sin(j+seed)**2;
      lock(14+j,lane,start,.91+.08*Math.sin(3*j),31,.64,.78,.85,true);
    }
  }
}
