import { proportions } from './identity.js';
import { vec, color, tau } from './mesh.js';

// Measurements in head space. At eye level the bridge is 11.7 cm forward
// of the joint. The nose tip is much further out and below the glasses.
export function glasses(mesh,o){
  const {rig,skin,vertex,trim,faces,light}=mesh;
  const h=rig.at('Head'), w=skin('Head');
  const {scale,eyeDepth,f}=o.body??proportions(o);
  const round=o.frame==='round', square=o.frame==='square';
  const span=(3.53-.15*f)*scale+.164*o.eyes, width=(round?2.41:2.55)*scale;
  const height=square?1.58:round?2.13:1.95, yc=f?8.68:9.29;
  const ink=color(round?'#a78357':square?'#262429':'#392728');
  // Give the wire a narrow triangular section and spend the remaining
  // vertices rounding the lenses. No separate lens or transparent pass.
  const r=round?.079:square?.124:.093, n=light?24:o.portrait?40:24, sides=light?3:o.portrait?5:4;
  const edge=a=>Math.sign(a)*Math.abs(a)**(square?.58:round?1:.85);
  // Slight wrap around the cheekbones and pantoscopic tilt towards the cheeks.
  const depth=(x,y)=>(f?11.82:13.12)-.028*(x/scale)**2+.11*y+o.nose*.32+eyeDepth;
  const point=(x,y,z)=>[vec(x,y,z).add(h),w];
  for(const sign of [-1,1]){
    let start;
    for(let i=0;i<n;i++){
      const angle=tau*i/n, x=edge(Math.cos(angle)), y=edge(Math.sin(angle));
      for(let j=0;j<sides;j++){
        const radial=j*tau/sides+(light?.45:0),d=r*Math.cos(radial);
        const X=sign*span+x*(width+d)*(1+(o.frame==='oval'?.075*y:0));
        const Y=y*(height+d)+.075*sign*x;
        const p=vec(X,yc+Y,depth(X,Y)+r*Math.sin(radial)).add(h);
        const shine=.74+.48*d*y/r+(round?1.04:.46)*Math.max(0,Math.sin(radial));
        const k=vertex(p,ink.clone().multiplyScalar(shine),w,.5,.95);
        start??=k;
      }
    }
    for(let i=0;i<n;i++)for(let j=0;j<sides;j++){
      const id=(a,b)=>start+(a%n)*sides+b%sides;
      faces[0].push(id(i,j),id(i+1,j),id(i+1,j+1),id(i,j),id(i+1,j+1),id(i,j+1));
    }
    // The hinges follow the top outside quarter. Curve the temples
    // around the skull, landing above the ear even on narrower heads.
    const a=tau*Math.round(n/12)/n;
    const hinge=edge(Math.sin(a));
    const x=span+width*edge(Math.cos(a))*(1+(o.frame==='oval'?.075*hinge:0));
    const y=height*hinge+.075, ear=8.75-.91*f;
    trim([[x/scale,yc+y,depth(x,y)],[6.48,yc+y+.015,depth(x,y)-.17],
      [7.09,yc+y+.04,9.12],[ear,10.36-.4*f,2.4],
      [ear+.13,10.27-.37*f,.13],[ear-.18,8.27,-1.62]]
      .map(([a,y,z])=>point(a*sign*scale,y,z)),r*1.13,ink);
    // Two small pad arms meet the sides of the actual bridge.
    trim([point(sign*(span-width+.026),yc-.12,depth(span-width,-.12)),
      point(sign*(.81+.04*o.nostrils),yc-.34,depth(.8,0)-.69)],.073,ink);
  }
  trim([-1,-.58,0,.58,1].map(s=>point(s*(span-width+.079),yc+.67-.32*s*s,depth(s,.4)+.04)),r,ink);
}

export function beanie(mesh,o){
  const h=mesh.rig.at('Head'), w=mesh.skin('Head');
  // Folded cuff tucked in under the lower edge. The opening slopes from
  // just above the brow over the tops of the ears to the nape.
  const {scale,f}=o.body??proportions(o);
  const rows=[
    [10.6,7.45,.42],[10,8.59,.66],[10.16,9.05,.86],[10.55,9.26,1],
    [13.29,9.48,.97],[13.62,9.38,1],[13.75,9.12,.74],[13.6,8.87,.52],
    [14.25,8.99,.91],[16.4,8.87,.98],[18.6,8.34,1],[20.54,7.24,.98],
    [22.12,5.63,.93],[23.25,3.54,.88],[23.75,1.6,.72],[23.62,0,.55]
  ];
  mesh.loft(32,mesh.light?rows.filter((_,i)=>![3,5,8,10,14].includes(i)):rows,([y,r,l],s,c,a)=>{
    const crown=Math.max(0,(y-14)/10), rib=1+.009*Math.cos(12*a);
    const gathers=crown**2*(.49*Math.sin(5*a+.6*crown)+.19*Math.sin(8*a));
    const radius=r*rib*(1+gathers*.13);
    // The female base has a deeper occiput. Carry the cuff around it
    // and down the nape, leaving the brim and ears in place.
    const back=f*Math.max(0,-c)*r;
    const p=vec(radius*s*scale-.47*crown,
      y+.31*r*c+.22*s*r/9+gathers*r*.085-.12*back,
      1.86+radius*c*(c<0?1.146:1.185)-1.6*crown-(.17-.105*c*c)*back);
    return [p.add(h),color(o.cap,l*(1+gathers*.38)),w,[.5+.49*s,(478+(y-10)*2.1)/512]];
  });
}
