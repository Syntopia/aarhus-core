import { Color } from 'three';
const clamp=x=>Math.min(1,Math.max(0,x));

export function skinTint(o){
  // The head and body already carry a warm tint. Compensate for it when
  // applying darker swatches so the reds don't saturate twice.
  const c=new Color(o.skin);
  const a=1-c.g;
  c.r*=1-.14*a;
  c.g*=1+.21*a;
  c.b*=1+.34*a;
  // In linear colour the darkest swatches have already lost most
  // of their midtones before they multiply the base atlas.
  if(o.gender==='female'){
    c.multiplyScalar(1+.67*a*a);
    c.g*=1+.135*a;
    c.b*=1+.168*a;
  }
  return c;
}

// Distances in centimetres. The eyes and lids share the same deformation.
export function proportions(o) {
  const female=o.gender==='female', f=Number(female);
  const old=clamp((o.age-30)/58), youth=clamp((35-o.age)/17);
  const frame=.18+.67*f+.23*o.shape;
  const scale=1+(.081+.014*f)*o.face+.012*f+.019*o.build;
  const hair=new Color(o.hair);
  // A light ash swatch can shift green after independent dye variation.
  if(hair.r>hair.b && hair.g>hair.b){
    const warm=female?.68:.58;
    hair.g=Math.min(hair.g,warm*hair.r+(1-warm)*hair.b);
    hair.b+=.056*(hair.r-hair.b);
  }
  const silver=clamp((old-.24)*(female?1.21:1.73+.26*o.tilt));
  hair.lerp(new Color('#bdbbb8'),silver**2);
  // Use different combinations of the existing controls for the left
  // and right sides. A higher brow needn't pull the nose or lip with it.
  const arch=.8*o.tilt-.54*o.brow+.41*o.cheeks;
  const lean=o.asymmetry+.24*o.tilt;
  const beard=female?0:o.finish==='beard'?1:o.facialHair==='trim'?.64:0;
  return {female,f,frame,old,youth,scale,hair,arch,lean,beard,
    bridge:.68*o.nose-.64*o.nostrils+.31*o.chin,
    corner:.72*o.mouth-.58*o.length+.46*o.lips,
    browBias:.76*o.asymmetry-.43*o.cheeks+.35*o.lids,
    lipBias:.68*o.asymmetry+.47*o.chin-.48*o.eyes,
    hips:o.hips*2.35+o.shape*.8+f*1.35,
    eyeDepth:-.1*frame-.16*old,
    // The male base already has a wide orbit. Don't move it further
    // out as the lower face narrows or the temples broaden.
    eyeSpread:female?.36*o.eyes-.19-.065*o.face:.199*o.eyes-.426-.104*o.face+.024*o.jaw};
}

export function sculpt(p,q,n,head,o,d,globe=false){
  const {female,f,frame,old,youth,scale}=d;
  const x=Math.abs(p.x), y=p.y-head.y, z=p.z-head.z;
  const front=clamp((z-2)/6), middle=clamp(1-x/6);
  const cheek=Math.exp(-((y-6.45)**2)/16)*clamp((x-1.6)/2)*clamp(z/7);
  const jaw=clamp((9-y)/6.7)*clamp((y+5)/4);
  const chin=Math.exp(-((y+.45)**2)/4.3)*front;
  const brow=Math.exp(-((y-11.65)**2)/1.82)*front;
  const soft=.42*o.cheeks+.16*youth+.07*f+.21*o.build-.22*old;
  // Taper from the cheekbone to the chin independently of head width.
  // Limit the taper to the face, leaving the jaw hinge and neck in place.
  const taper=f*clamp((8.6-y)/7)*clamp((y+3.1)/3.2)*clamp((z-1.6)/4);
  const width=female?.114*o.jaw-.063*frame+.038*old+.043*o.build:
    .054*o.jaw-.038*frame+.02*old+.017*o.build+.015-.026*o.face;
  const sx=scale-taper*(.054+.042*o.jaw+.05*o.face)+(.026-.011*f)*o.face*cheek+jaw*width;
  q.x*=sx;
  q.x+=Math.sign(p.x)*(cheek*soft*.48+(.61-.34*f)*chin*o.chin)*clamp(x/3);
  q.z+=cheek*(soft+.11*f)+brow*(.21*o.brow-.355*f+.11);
  q.z+=chin*(o.chin*.46-.16*f)-frame*.41*jaw;
  q.y+=jaw*(.1*f-.24*o.jaw-.59*old)-front*clamp((9-y)/9)*o.length*(female?1.38:.79);
  // Shorten the lower third towards the chin, keeping the jaw hinge fixed.
  q.y+=chin*(youth*.21-.18*o.chin)+f*front*clamp((8-y)/9)*(-.06+.27*clamp(x/3));
  const eye=clamp((3.45-Math.abs(y-9.9+.68*f))/1.85)*clamp((z-3)/3)*clamp(x/1.53)*clamp((7.4-x)/2.45);
  q.x+=(d.eyeSpread-(1-f)*.094*(x-3.38))*eye*Math.sign(p.x);
  q.z+=front*d.eyeDepth;
  // A little fullness below the eye and a lower cheek line with age.
  const orbit=Math.exp(-((y-8.52)**2)*1.62-((x-3.57)**2)*.46)*front;
  q.z+=old*old*(orbit*.21-.16*cheek);
  q.y-=old*old*(.18*orbit+.32*cheek);
  q.y+=eye*((y-9.9+.68*f)*(.129*o.lids-.102*f-.064*(1-f)-.14*old)
    +(x-3.2)*(.046*o.tilt+.028*f)-.13*old);
  const lip=Math.exp(-((y-2.65)**2)/4.42)*clamp((z-6)/3);
  q.x+=(female?o.mouth*.16+.072:o.mouth*.105-.012)*lip*p.x*clamp((6.4-x)*.35);
  q.y+=lip*((y-2.58)*(.27*o.lips+.29*f-.15*old)-.058*old*x+.019*x+(.004+.017*f)*x*x-.089*f);
  q.z+=lip*(.24*o.lips+.27*f)*middle;
  // Don't compress the philtrum when short faces and low noses combine.
  q.y-=lip*.32*clamp(old-o.length*.48);
  const nose=Math.exp(-((y-6.35)**2)/7.5-x*x/4.2)*clamp((z-6)/3);
  q.x+=p.x*nose*(.46*o.nostrils+.079*old-.092*f);
  q.z+=nose*(1.14*o.nose-.27*f+.18*old);
  q.z-=.085*Math.exp(-((y-5.3)**2)/.48)*front*clamp(x)*clamp(2.5-x);
  q.y-=nose*(.49*old+.29*o.nose+.15*f);
  q.z+=front*(.17*Math.exp(-((y-1.6)**2)/3.2-x*x/12)+.095*chin);
  if(female){
    // Separate the cheek mound, plane below it and the tip of the chin.
    const mound=front*Math.exp(-((x-3.85)**2)/5-((y-6.57)**2)/5.5);
    const hollow=front*Math.exp(-((x-4.9)**2)/2.8-((y-3.55)**2)/4.3);
    q.z+=mound*(.24+.076*o.cheeks+.13*old)-hollow*(.074+.042*old)-.21*lip*middle;
    q.x+=Math.sign(p.x)*((.11+.18*old)*mound+.087*hollow);
    q.y+=front*clamp((7-y)/7)*(.09+.28*o.chin)-.2*mound;
    q.z+=chin*(.164-.12*o.chin);
    // The root, bridge, tip and wings have different widths. Ease the
    // profile into the brow while keeping the alar fold behind the tip.
    const tip=front*Math.exp(-x*x/1.26-((y-5.86)**2)/.71);
    const bridge=front*Math.exp(-x*x/1.46-((y-7.75)**2)/3.1);
    const wing=front*Math.exp(-((x-1.28)**2)/.53-((y-5.43)**2)/.81);
    q.z-=nose*(.21+.53*o.nose);
    q.z+=.24*wing+.21*bridge+.052*tip;
    q.x+=p.x*(tip*.094+bridge*.105+wing*(.027-.108*o.nostrils));
    q.y+=.01*tip+.06*wing+.082*bridge;
    // Keep a continuous curve from the cheek to the masseter on a
    // slim jaw, and round the angle under a wide jaw towards the chin.
    const angle=clamp((x-2.8)/2.2)*clamp((z-1.2)/2.5)*Math.exp(-((y-1.3)**2)/7);
    q.x+=Math.sign(p.x)*angle*(.053-.35*o.jaw-.09*o.face);
    q.y+=angle*(.21+.24*o.jaw);
    q.z+=.072*old*lip;
    q.y-=chin*(.087+.16*clamp(-o.length));
    const under=clamp((-y+.6)*.6)*clamp((y+5)*.4)*clamp((z-3.8)*.46);
    q.y+=under*clamp((10.1-z)*.28)*(.65-.47*old-.22*o.build);
    // Full lower lip, cupid's bow and the two shallow philtral ridges.
    const cushion=front*Math.exp(-((y-2.29)**2)/.31-x*x/2.5);
    const philtrum=front*Math.exp(-((y-3.77)**2)/.62-((x-.51)**2)/.16);
    const bow=front*Math.exp(-((y-3.28)**2)/.26-x*x/2.5);
    q.z+=cushion*(.015+.086*o.lips)+.069*philtrum+bow*(.157+.073*o.lips);
    q.y+=.026*philtrum-.111*cushion+.081*lip;
    // Keep lid and globe together. Shift the brow relative to them.
    q.y+=eye*(.08+.053*(y-9.22))+.24*brow*o.brow-.036*brow*(x-3.1);
    q.y+=lip*(.09-.106*(y-2.58)+.114*o.mouth);
    q.x+=lip*(.066*o.mouth+.071-.041*o.face)*p.x;
    q.y+=lip*(.084-.085*o.lips)*(y-2.58);
    // A wide, short face used to lose almost its entire chin. Keep
    // length variation, but ease the extremes as the jaw widens.
    q.y+=front*clamp((9-y)/9)*o.length*(.46+.28*clamp(o.face-o.length*.4));
    // Feather the outer cheek into the jaw. Wide faces with high
    // cheekbones need room below the mouth as well as over the cheek.
    const outer=clamp((x-2.7)/2.69)*front;
    q.x-=Math.sign(p.x)*outer*(.08+.27*o.cheeks+.19*o.face)*cheek;
    q.x+=Math.sign(p.x)*outer*cheek*(.11+.19*old);
    q.y-=front*clamp((5.46-y)/6.7)*(.22+.47*clamp(o.face-o.length));
    q.z+=eye*(.12*o.lids-.02);
    q.y+=eye*(y-9.22)*(-.019-.04*o.lids+.081*old);
  }else if(z>1.3){
    // The other base has a longer, flatter mandible and a deeper brow.
    // Sculpt its jaw angle separately from its chin and cheekbone.
    const angle=clamp((x-2.65)*.32)*clamp((z-1.3)/2.8)*Math.exp(-((y-1.54)**2)/11);
    const under=clamp((1.1-y)*.51)*clamp((y+5)*.49)*clamp((z-4.1)*.52);
    const lean=clamp(-o.build-.36*o.jaw);
    q.x+=Math.sign(p.x)*angle*(.4*lean-.215-.12*o.face-.08*o.jaw);
    q.y+=angle*(.44-.13*o.jaw)+under*clamp((11.78-z)*.246)*(.72-.34*old);
    // Keep a chin below the lips even with a short, wide jaw. Soften
    // the underside as the lower jaw curves back to the hinge.
    q.y-=front*clamp((7-y)/7)*(.43+.24*clamp(o.jaw-o.length));
    q.y-=chin*(.28+.165*o.chin);
    q.z-=chin*(.36+.29*o.chin)+.16*lip*middle;
    const cheekbone=front*Math.exp(-((x-4.48)**2)/5.3-((y-7.48)**2)/6.7);
    q.z+=cheekbone*(.14-.11*o.cheeks)-.22*brow;
    // The thin base caves in below its cheekbones. Preserve the soft
    // plane from the outer corner of the eye to the angle of the jaw.
    const pad=front*clamp((x-2)*.57)*Math.exp(-((y-4.9)**2)/11);
    q.z+=pad*(.24+.13*o.cheeks+.17*lean);
    q.x+=Math.sign(p.x)*pad*(.14+.24*lean);
    q.y+=pad*(.11-.16*old);
    const hollow=clamp((x-1.6)*.46)*front*clamp((y-1.1)*.52)*clamp((7.6-y)*.51);
    q.z+=hollow*(.16-.07*o.jaw);
    q.y+=eye*((y-9.9)*(.002+.089*old-.074*o.lids)-.063);
    q.z+=eye*(.029+.092*o.lids);
    // Keep a visible stop at the nasal root, especially in profile.
    const bridge=front*Math.exp(-x*x/2.63-((y-8.68)**2)/3.7);
    const tip=front*Math.exp(-x*x/1.82-((y-6.12)**2)/1.16);
    q.z-=nose*(.66+.54*o.nose)+bridge*(.36-.18*o.brow);
    q.x-=p.x*nose*(.06+.21*o.nostrils);
    q.y+=tip*(.13-.08*o.nose)+.05*bridge;
    const ala=front*Math.exp(-((x-1.36)**2)/.39-((y-5.67)**2)/.68);
    q.x+=p.x*(ala*.093+bridge*(.087+.088*o.nose));
    q.z+=ala*(.126-.096*o.nostrils);
    q.y-=ala*(.11+.086*o.nostrils);
    q.y+=nose*(.19-.21*o.nose);
    q.z+=tip*(.081-.13*o.nostrils);
    q.z+=bridge*(.13+.14*o.chin);
    // Lift the centres slightly and turn the corners into the cheek.
    const corners=clamp((x-1.16)*.76);
    q.y+=lip*(.089+.062*o.mouth-.105*(y-2.58)+.041*corners);
    // Ease the central lip line under the nose. A stronger ridge
    // above the upper lip should not pull its corners out with it.
    const philtrum=front*Math.exp(-2.87*(x-.53)**2-1.3*(y-4.19)**2);
    q.z+=philtrum*(.087+.064*o.lips);
    q.x+=p.x*lip*(.024-.06*o.lips)*clamp((3.11-x)*.62);
    q.z+=lip*(-.17-.17*corners+.13*o.lips);
    q.x-=p.x*lip*(.014+.043*o.mouth)*clamp((4.3-x)/2);
    // Ease the silhouette across the outer cheek. The broad orbit
    // should narrow gradually instead of ending in a pointed shelf.
    const side=clamp((x-3.1)/3)*clamp((z-2.7)/3);
    const upper=Math.exp(-((y-7.5)**2)/9.3);
    const lower=Math.exp(-((y-3.19)**2)/8.6);
    q.x+=Math.sign(p.x)*side*((.164+.174*lean)*lower-(.27+.19*o.cheeks)*upper);
    q.z+=side*(.08*lower-.08*upper);
    // Let the midface lengthen below the eyes. Carry the mouth and
    // chin along with the nose, leaving room between the nose and lip.
    const span=.62*o.length+.22*o.nose-.16*o.cheeks;
    const mid=front*clamp((9.4-y)*.23)*clamp((y+5)*.24);
    q.y-=mid*span*(.61+.26*middle);
    q.x+=p.x*(ala*.14*o.nostrils+.1*bridge*o.nostrils+.13*nose*o.nose);
    q.z+=tip*.34*o.nose+.15*bridge*d.bridge;
    q.x+=Math.sign(p.x)*angle*(.23*o.jaw+.23*o.chin);
    q.y+=.21*lip*(y-2.6)*o.lips;
    q.z+=.17*lip*o.lips*middle;
  }
  const neck=clamp((4-y)/5)*clamp((8-z)/4);
  // Widen the neck gradually where it meets the trapezius.
  const base=clamp((-1-y)*.166);
  q.x*=1+neck*(.057*o.build-.03-.032*f+.025*f*o.build-.023*f*clamp((y+5)*.24)+.125*base*base);
  q.z+=neck*front*base*.18;
  if(front>0&&y<16&&y>-4){
    const side=Math.sign(p.x), male=1-f;
    const lateral=side*clamp(x*.7);
    // Let the cheekbones carry the width and let the soft tissue
    // fall away below. Carry the chin round to the sides of the jaw.
    const cheekTop=front*Math.exp(-.32*(x-4.9)**2-.22*(y-7.6)**2);
    const below=front*Math.exp(-.34*(x-4.9)**2-.18*(y-4.35)**2);
    q.x+=side*(cheekTop*(.1+.08*o.cheeks-.19*f*o.face)-below*(.074+.08*old-(.22-.146*male)*o.build));
    q.z+=cheekTop*(.12+.09*o.cheeks-.14*f)-below*(.18+.1*old-.14*o.build-.16*male);
    const lower=front*clamp((7-y)/4)*clamp((y+4)*.5);
    q.x+=lower*(.27*d.lean-.14*d.lipBias);
    q.y+=lateral*(.16*d.lean*cheek+.17*d.lipBias*lip);
    q.z+=lateral*(.18*d.browBias*cheekTop+.17*d.lipBias*below);
    // A convex or concave bridge, slight deviation at the tip, and a
    // separate plane for each wing. Preserve the width of the septum.
    const ridge=front*Math.exp(-.82*x*x-.36*(y-7.42)**2);
    const wing=front*Math.exp(-1.85*(x-1.42)**2-1.21*(y-5.62)**2);
    const tip=front*Math.exp(-.64*x*x-.89*(y-5.82)**2);
    q.x+=nose*(.32*d.lean-.16*o.cheeks)+p.x*ridge*(.15*o.nostrils-.09*d.bridge);
    q.z+=ridge*(.37*d.bridge+.066)+wing*(.19+.23*o.nostrils)+tip*(.08+.22*o.nose);
    q.y+=wing*(.19*o.nostrils+.12*side*d.lean)+tip*(.16-.37*d.bridge);
    // The upper lip rolls out above the seam. The lower lip sits
    // ahead of a hollow, which was nearly flat on the male template.
    const upper=front*Math.exp(-.29*x*x-3.1*(y-3.42)**2);
    const bottom=front*Math.exp(-.27*x*x-3.2*(y-2.14)**2);
    const fold=front*Math.exp(-.21*x*x-2.65*(y-1.16)**2);
    const cupid=front*Math.exp(-3.85*(x-.54)**2-1.86*(y-3.86)**2);
    const corner=lip*clamp((x-.58)*.61);
    q.y+=corner*((.117+.043*f)*d.corner-.07*old)-lip*(.06*male+.09*o.nose);
    q.y+=upper*(.17*o.lips+.03*male)-bottom*(.14*o.lips+.053*male)+.063*cupid;
    q.z+=upper*(.08+.135*o.lips)+bottom*(.065+.124*o.lips)+.053*cupid;
    q.z-=fold*(.15+.18*male+.19*o.chin)+corner*(.07+.13*d.corner);
    q.z+=chin*front*(.09+.18*o.chin)+lower*(.26*o.jaw-.24*male);
    // Recess the nasolabial crease under the cheek. The nearer side
    // of the ridge rolls into the muzzle, especially on older faces.
    const line=x-1.64+.43*(y-5.45);
    const furrow=front*Math.exp(-.32*(y-4.02)**2);
    const age=old*(.89+.44*o.cheeks)+.16*male;
    q.z+=furrow*((.076+.21*age)*Math.exp(-1.04*(line-.81)**2)
      -(.067+.24*age)*Math.exp(-3.1*line*line));
    q.y-=age*.16*below;
    const pad=front*clamp((x-2.55)*.76)*Math.exp(-.31*(y-1.7)**2);
    q.x+=lateral*pad*(.27*old+(.28-.19*male)*o.build+.13*o.jaw);
    q.y-=pad*(.3*old+.18*o.jaw);
    if(d.beard){
      // Round the stubble into the jaw without moving the lip edges
      // or creating a second shell over the animated mouth.
      const depth=d.beard*lower*clamp((1.83-y+.82*clamp(x-2)*x)*.44);
      q.x+=depth*side*.31*clamp(x*.266);
      q.z+=depth*(.41-.19*clamp(x*.26));
      q.y-=depth*.46*clamp((1.65-y)*.57);
    }
    // Tuck the eyes under the brow. Shift the same points on the
    // globe and both eyelids, including the lash attachment.
    const offset=x-(3.45-.29*f);
    const arch=front*Math.exp(-.75*(y-11.56+.42*f)**2-.12*offset*offset);
    const axis=clamp(offset*.46+.5);
    q.y+=arch*(.24*o.brow+.135*d.arch*(2*axis-.64)+.154*side*d.browBias+.082*male);
    q.z+=arch*(.08+.045*male+.18*o.brow);
    q.y+=eye*(.075*side*d.lean+.058*offset*o.tilt+.042*d.arch);
    q.z+=eye*(.16*o.lids-.12*old-.114*male);
    // Narrow the gap under a heavy upper lid without flattening the
    // iris. Weight the centre and outer corner separately so a face
    // can have a round, hooded or almond-shaped eye on the same rig.
    if(eye&&!globe){
      const dy=y-(9.82-.8*f);
      const aperture=eye*clamp(1.86-Math.abs(dy)*1.62)*clamp(1.38-.63*Math.abs(offset));
      const opening=(.129+.029*f)*o.lids-.013*old-.076+.067*side*d.browBias;
      q.y+=aperture*(dy*opening-.044*male+.032*f-.066*offset*o.cheeks);
      q.z+=aperture*(.034-.036*o.lids);
    }
  }
  // Change the ear rim's projection and the length of the lobe
  // independently of the face width. Keep its root against the head.
  if(x>6&&y>2&&y<12){
    const ear=clamp((x-6)*.8)*clamp((5.5-z)*.64)*clamp((z+2)*.5);
    q.x+=Math.sign(p.x)*ear*(.39*o.jaw-.49*o.cheeks+.13*old);
    q.y+=ear*(.44*o.length+.16*o.eyes-.51*old*clamp((7-y)*.4));
  }
  n.x/=sx;
  n.z-=cheek*soft*.095;
  n.y+=cheek*soft*(y-6.65)*.09;
}
