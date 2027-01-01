import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';

// Shared portrait-only detail. Coordinates are those of the four face maps,
// cropped to the forehead, cheeks and chin. No photographed skin is added.
let atlas;
export function skinDetail(){
  if(atlas)return atlas;
  const n=512, data=new Uint8ClampedArray(n*n*4);
  let seed=547;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<data.length;i+=4){
    data[i]=128+(rand()-.5)*53;
    data[i+1]=128;
  }
  function dot(x,y,r,channel,gain){
    const u=(x+64)*4,v=(y-40)*4,w=4*r;
    for(let j=Math.max(0,Math.floor(v-w));j<=Math.min(v+w,n-1);j++){
      for(let i=Math.max(0,Math.floor(u-w));i<=Math.min(u+w,n-1);i++){
        const d=1-((u-i)**2+(v-j)**2)/(w*w);
        if(d>0)data[(i+j*n)*4+channel]+=d*gain;
      }
    }
  }
  // Diffuse freckles and smaller depressions with a soft raised edge.
  for(let i=0;i<5800;i++){
    const x=rand()*122-61,y=49+rand()*112;
    const r=.26+rand()*.31;
    dot(x+.21,y+.27,r,0,45);
    dot(x,y,r,0,-66);
    if(i<330)dot(x*.71,101+(rand()+rand()-1)*21,r*1.72,0,-19-72*rand());
  }
  function hair(x,y,dx,dy,bow,channel,gain){
    for(let i=0;i<12;i++){
      const t=i/12;
      dot(x+t*dx,y+t*dy+bow*t*(1-t),.287-.144*t,channel,gain);
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<122;i++){
      const u=7+rand()*27, y=78+.016*(u-26)**2+Math.max(0,u-27)*.16;
      const t=Math.min(1,(u-7)/14);
      hair(s*u,y+rand()*3-1,s*(.63+t*3+rand()),-3.1+3.8*t+rand()*.97,-2.46,2,100+rand()*114);
    }
    // A dense moustache and shorter, swept whiskers on the cheeks.
    for(let i=0;i<7400;i++){
      const u=rand()*55, y=113+rand()*44;
      const lip=u<19&&y<128;
      if(u<15&&y>125&&y<139-u*.18)continue;
      if(lip&&(y<117+u*.23||y>123+u*.18||u<1))continue;
      if(!lip&&y<130-.46*Math.max(0,u-14)+rand()*14)continue;
      const len=(.73+rand()*2.43)*(lip?1:1.93);
      const grey=rand()<(.16+.42*y/160);
      const turn=Math.min(1,Math.max(0,(u-11)/24));
      hair(s*u,y,s*len*(lip?.63:1.15-.32*turn+rand()*.42),len*(lip?1:1.13-1.81*turn),-.88*rand(),
        grey?3:1,grey?(rand()*134+22)*(lip?.61:1):-18-rand()*38);
    }
  }
  atlas=new DataTexture(new Uint8Array(data.buffer),n,n);
  atlas.generateMipmaps=true;
  atlas.minFilter=LinearMipmapLinearFilter;
  atlas.magFilter=LinearFilter;
  atlas.needsUpdate=true;
  return atlas;
}
