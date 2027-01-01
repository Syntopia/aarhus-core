// Sampled poses overwrite the bone matrices every frame. Stagger the short
// closing and opening phases by identity, independent of the walking loop.
export function eyelids(names){
  return ['L','R'].flatMap(s=>['Top','Bottom'].map(end=>names.indexOf(s+'EyeBlink'+end)));
}
export function blink(bones,lids,time,seed,o){
  const phase=(time+seed*1.371)%(3.15+.17*(seed%9));
  if(phase>.19)return;
  const t=phase<.07?phase/.07:(.19-phase)/.12;
  const weight=t*t*(3-2*t);
  // The male lower lid sits further down. Wider openings also need
  // more travel to hide the last sliver of sclera on a closed blink.
  const travel=(o?.gender==='male'?1.26:1.04)+.24*(o?.lids||0);
  for(let i=0;i<4;i++){
    const e=bones[lids[i]].matrixWorld.elements;
    const y=weight*(i%2?.39:-travel),z=weight*.19;
    for(let k=0;k<3;k++)e[12+k]+=y*e[4+k]+z*e[8+k];
  }
}

function step(t){
  if(t<=0)return 0;
  if(t>=1)return 1;
  return t*t*(3-2*t);
}

// Hold a gaze between quick glances. One uniform for both irises
// keeps their focus together without touching the eyeball geometry.
export function glance(target,o,phase){
  const t=phase%1, {asymmetry=0,lids=0,gaze=0}=o;
  const look=step((t-.18)*61)-step((t-.35-.13*lids)*49);
  const down=step((t-.66)*57)-step((t-.77-.08*asymmetry)*47);
  const sign=asymmetry<0?-1:1;
  // Respect the full gaze range of the studio at either extreme.
  const x=4.2*gaze+sign*(1.39*look-.62*down);
  target.set(Math.max(-4.2,Math.min(4.2,x)),.29*look-.84*down);
}
