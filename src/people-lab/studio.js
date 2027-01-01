import { stances } from './stance.js';
import { isDress } from './fabric.js';
import { identity, faces, bases, palettes, choices, randomFigure } from './variations.js';
import { loadBases } from './rig.js';
import { studio } from './stage.js';
import { defaults } from './person.js';

const $=s=>document.querySelector(s), all=s=>document.querySelectorAll(s);
const canvas=$('canvas'), stage=studio(canvas,()=>dirty=true), {view}=stage;
const presets={
  'Harbour':{age:64,finish:'beard',hair:'#686666',shape:-0.48,build:0.49,face:0.24,hairstyle:'sweep',glasses:true,jaw:0.39,cheeks:0.42,length:0.47,gaze:-0.36,iris:'#536670',nose:0.32,lids:-0.36,top:'#263f4c',eyes:-0.16,chin:0.2,tilt:0.08},
  'Linen':{gender:'female',age:31,hairstyle:'bob',height:0.92,gaze:-0.21,hair:'#c59e74',finish:'flax',style:'shift',tilt:0.43,jaw:0.14,mouth:0.25,eyes:-0.06,nose:0.08,lips:0.19,cheeks:0.34,top:'#1f1f29',shoe:'#292829',build:-0.15,waist:0.11,hem:0.25,face:-0.05,lids:0.38,iris:'#4e606c',brow:0.16,chin:0.1,length:0.05},
  'Coast':{gender:'female',age:35,hairstyle:'long',height:0.98,gaze:0.69,hair:'#35211d',finish:'flax',style:'midi',lids:0.43,brow:0.2,face:-0.15,length:0.13,chin:0.13,nose:0.22,mouth:0.22,lips:-0.03,print:'brush',top:'#1a3560',shoe:'#eadbc8',fit:0.3,eyes:0.02,tilt:0.4,iris:'#536670',cheeks:0.31,jaw:0.14},
  'Harbour walk':{gender:'female',age:41,hairstyle:'bun',height:.94,finish:'flax',style:'tank',jaw:.38,brow:.36,nose:-.32,eyes:.32,cheeks:.28,face:.38,top:'#f6f1dc',bottom:'shorts',pants:'#252239',shoe:'#e8e3df',hem:1},
  'Summer':{gender:'female',age:29,hairstyle:'bun',height:.94,finish:'flax',style:'sundress',print:'floral',top:'#983447',shoe:'#f4ede0',hips:.32,build:-.19},
  'Market':{gender:'female',age:47,hairstyle:'bob',height:.91,finish:'flax',style:'blouse',top:'#db7085',bottom:'jeans',cut:'tapered',pants:'#486780',shoe:'#ede7dd',build:.21},
  'Terrace':{gender:'female',age:25,hairstyle:'bun',height:.92,finish:'flax',style:'cami',top:'#892980',bottom:'jeans',pants:'#292933',cut:'tapered',fit:-.35},
  'Garden':{gender:'female',age:58,hairstyle:'sweep',height:.9,finish:'flax',style:'dress',print:'dot',top:'#1d425a',glasses:true},
  'Beach':{age:35,hairstyle:'crop',style:'tee',print:'stripe',bottom:'shorts',pants:'#b8a689',top:'#f6f1dc',shoe:'#31323b'},
  'Sunday':{gender:'female',age:38,hairstyle:'bun',shape:.85,finish:'flax',height:.92,cut:'relaxed',style:'hoodie',top:'#983f31',pants:'#27394c',shoe:'#eee6d4',fit:.66,face:-.25,jaw:.34,hat:true,cap:'#353635'},
  'Studio':{gender:'female',age:25,hairstyle:'long',hair:'#633623',shape:.41,finish:'flax',height:.93,cut:'tapered',frame:'round',style:'sundress',print:'floral',top:'#983447',pants:'#444849',shoe:'#472f28',shoulders:-.32,build:-.25,face:.11,nose:-.4,hips:.26},
  'Cyclist':{age:21,hairstyle:'curls',hair:'#392822',style:'jacket',top:'#b97822',pants:'#273132',shoe:'#eaeade',hem:.65,build:.15,jaw:-.75,nose:.6},
  'Gallery':{gender:'female',age:71,hairstyle:'bob',hair:'#a3958a',finish:'flax',height:.89,style:'sweater',build:.38,waist:.21,top:'#6c394f',glasses:true},
  'Forest':{age:45,finish:'beard',shape:-.6,style:'hoodie',top:'#3b5944',pants:'#86745b',shoe:'#2c2e30',fit:.53,build:.5,shoulders:.6,hat:true}
};
const motions={...stances,walk:'Walk',neutral:'Stand',breathe:'Breathe',ride:'Cycle',hold:'Umbrella',talk:'Talk',talk2:'Explain',argue:'Argue',secret:'Whisper',yell:'Shout',phone:'Phone',music:'Music',happy:'Happy',sad:'Sad',sit1:'Seated 1',sit2:'Seated 2',sit3:'Seated 3',sit4:'Seated 4',bind:'Bind pose'};
const tabs={
  body:{shape:'Silhouette',height:'Stature',build:'Build',shoulders:'Shoulders',chest:'Chest',waist:'Waist',hips:'Hips'},
  face:{asymmetry:'Asymmetry',finish:'Complexion',skin:'Skin tone',face:'Face width',length:'Face length',cheeks:'Cheek fullness',jaw:'Jaw',chin:'Chin',brow:'Brow',gaze:'Gaze',eyes:'Eye spacing',tilt:'Eye tilt',lids:'Eye opening',nose:'Nose projection',nostrils:'Nose width',mouth:'Mouth width',lips:'Lip fullness'},
  hair:{hairstyle:'Hairstyle',hair:'Hair colour',facialHair:'Facial hair',iris:'Eye colour',hat:'Knit cap',cap:'Cap colour',glasses:'Glasses',frame:'Frames'},
  wardrobe:{style:'Garment',print:'Pattern',top:'Fabric colour',bottom:'Bottoms',cut:'Trouser cut',pants:'Bottom colour',shoe:'Trainers',fit:'Clothing ease',hem:'Hem position'}
};
const limits={height:[76,112,100],age:[18,88,1]};
let opts={...defaults,...presets.Harbour},ref=null,tab='body',rig,phase=.12,playing=true,spinning=false,dirty=true;
function select(el,entries){
  for(const [key,name] of Object.entries(entries))el.add(new Option(name,key));
}
select($('#motion'),motions);
select($('#preset'),Object.fromEntries([...Object.keys(presets),'Custom'].map(k=>[k,k])));
function mode(k) {
  view.mode=k;
  $('#stage').className=k;
  for(const el of all('[data-view]'))el.ariaPressed=String(el.dataset.view===k);
  dirty=true;
}
function make(){
  dirty=true;
  if(!rig)return;
  const {ms,triangles,vertices,calls}=stage.make(opts);
  const number=n=>n.toLocaleString('en');
  $('#stats').textContent=number(vertices)+' vertices · '+calls+' draws · '+ms.toFixed(1)+' ms build';
  const describe=o=>choices.gender[o.gender]+' · '+o.age;
  $('#left b').textContent=(ref?'Pinned · ':'Studio · ')+describe(ref||presets.Studio);
  $('#right b').textContent=describe(opts);
  $('#left span').textContent=number(stage.referenceCount())+' tris';
  $('#right span').textContent=number(triangles)+' tris';
  $('#quality').value=opts.light?'light':opts.standard?'standard':'full';
}
function unpin(){
  ref=null;stage.pin({...defaults,...presets.Studio,light:opts.light,standard:opts.standard});
  $('#pin').textContent='Pin current figure as reference';
}
async function load(){
  const msg=$('#loading');
  msg.hidden=false;msg.textContent='Loading rig…';
  try {
    const next=await loadBases(opts.finish);
    stage.use(next);rig=next;
    unpin();make();msg.hidden=true;
  }catch(e){msg.textContent='Could not load the figure. Please reload.';console.error(e);}
}
function pct(el){el.style.setProperty('--pct',(el.valueAsNumber-el.min)/(el.max-el.min)*100+'%');}
function change(k,v){
  opts[k]=v;
  $('#preset').value='Custom';
  make();
}
function sync(){
  for(const b of all('[data-gender]'))b.ariaPressed=String(b.dataset.gender===opts.gender);
  $('#age').value=opts.age;
  $('#years').value=opts.age;
  pct($('#age'));
}
for(const b of all('[data-gender]'))b.onclick=()=>{
  const female=b.dataset.gender==='female';
  if(opts.gender===b.dataset.gender)return;
  opts.finish=female?'flax':'crop';
  change('gender',b.dataset.gender);
  controls();
};
$('#age').oninput=e=>{change('age',e.target.valueAsNumber);sync();};
function controls(){
  sync();
  const pane=$('#controls');pane.replaceChildren();
  if(tab==='face'){
    const field=document.createElement('label'), el=document.createElement('select');
    field.className='row';field.textContent='Starting face';el.id='identity';
    el.add(new Option('Choose…',''));
    faces[opts.gender].forEach((_,i)=>el.add(new Option('Face '+(i+1),i)));
    el.onchange=()=>{
      if(el.value==='')return;
      Object.assign(opts,identity(opts.gender,Number(el.value)));
      $('#preset').value='Custom';controls();make();
    };
    field.append(el);pane.append(field);
  }
  for(const [key,label] of Object.entries(tabs[tab])){
    if(key==='facialHair'&&(opts.gender!=='male'||opts.finish==='beard'))continue;
    if((key==='hair'&&opts.hairstyle==='bald')||(key==='cap'&&!opts.hat)||(key==='frame'&&!opts.glasses))continue;
    const dress=isDress(opts.style);
    if((dress&&['bottom','cut','pants'].includes(key))||(key==='cut'&&opts.bottom==='shorts'))continue;
    const field=document.createElement('label'), title=document.createElement('span');
    title.textContent=dress&&key==='hem'?'Skirt length':label;field.append(title);pane.append(field);
    const el=document.createElement(choices[key]?'select':'input');el.id=key;
    if(palettes[key]){
      const row=document.createElement('div');row.className='swatches';field.append(row);
      const update=c=>{
        change(key,c);el.value=c;
        for(const b of row.querySelectorAll('button'))b.ariaPressed=String(b.value===c);
      };
      for(const c of palettes[key]){
        const b=document.createElement('button');b.value=c;b.style.setProperty('--swatch',c);
        b.ariaLabel=label+' '+c;b.ariaPressed=String(opts[key]===c);
        b.onclick=e=>{e.preventDefault();update(c);};row.append(b);
      }
      el.type='color';el.value=opts[key];el.ariaLabel='Custom '+label;
      row.append(el);el.oninput=()=>update(el.value);
    }else if(choices[key]){
      field.className='row';select(el,choices[key]);
      el.value=opts[key];el.onchange=()=>{
        if(key==='hairstyle'){opts.hat=false;change(key,el.value);controls();}
        else if(key==='style'||key==='bottom'){
          if(key==='bottom'&&el.value==='jeans')opts.pants='#456584';
          change(key,el.value);controls();
        }else change(key,el.value);
      };field.append(el);
    }else if(key==='hat'||key==='glasses'){
      field.className='row';el.type='checkbox';el.checked=opts[key];
      el.onchange=()=>{change(key,el.checked);controls();};field.append(el);
    }else{
      const out=document.createElement('output');
      title.className='row';title.append(out);
      el.type='range';[el.min,el.max]=limits[key]||[-100,100];
      el.value=Math.round(opts[key]*100);field.append(el);
      const update=()=>{out.value=el.value+(key==='height'?'%':'');pct(el);};
      update();el.oninput=()=>{update();change(key,el.valueAsNumber/100);};
      el.ondblclick=()=>{el.value=defaults[key]*100;el.oninput();};
    }
  }
}
function preset(name) {
  opts={...defaults,...presets[name],light:opts.light,standard:opts.standard};
  $('#preset').value=name;controls();make();
}
$('#preset').onchange=e=>{if(e.target.value!=='Custom')preset(e.target.value);};
$('#quality').onchange=e=>{opts.light=e.target.value==='light';opts.standard=e.target.value==='standard';if(!ref&&rig)unpin();make();};
$('#reset').onclick=()=>preset('Harbour');
let remaining=[];
$('#shuffle').onclick=()=>{
  opts={...randomFigure(),light:opts.light,standard:opts.standard};
  if(Object.hasOwn(stances,motion.value)&&!ref){
    // Sample all four before repeating, even when the previous round
    // ended on the first stance of the next one.
    if(!remaining.length||remaining.length===1&&remaining[0]===motion.value)
      remaining=Object.keys(stances);
    const other=remaining.filter(k=>k!==motion.value);
    motion.value=other[Math.floor(Math.random()*other.length)];
    remaining.splice(remaining.indexOf(motion.value),1);
    phase=0;
  }
  $('#preset').value='Custom';controls();make();
};
$('#pin').onclick=()=>{
  if(!rig)return;
  if(ref)unpin();
  else{
    ref={...opts};
    stage.pin(ref);mode('compare');$('#pin').textContent='Restore Studio preset';
  }
  make();
};
for(const el of all('[data-view]'))el.onclick=()=>mode(el.dataset.view);
for(const el of all('[data-tab]'))el.onclick=()=>{
  tab=el.dataset.tab;
  for(const btn of all('[data-tab]'))btn.ariaPressed=String(el===btn);
  controls();
};
for(const el of all('[data-shot]'))el.onclick=()=>{
  for(const btn of all('[data-shot]'))btn.ariaPressed=String(el===btn);
  const wasPortrait=view.shot==='head';
  view.shot=el.dataset.shot;
  if(rig&&wasPortrait!==(view.shot==='head')){
    if(ref)stage.pin(ref);else unpin();
    make();
  }
  view.yaw=view.shot==='side'?Math.PI/2:view.shot==='head'?-.17:-.34;
  view.zoom=1;view.tilt=.025;dirty=true;
};
for(const id of ['wire','bones','rotate']){
  const btn=$('#'+id);btn.onclick=()=>{
    const active=btn.ariaPressed!=='true';
    btn.ariaPressed=String(active);
    if(id==='rotate')spinning=active;else view[id]=active;
    dirty=true;
  };
}
function play(on){ playing=on;$('#play').ariaLabel=on?'Pause':'Play'; }
$('#play').onclick=()=>play(!playing);
window.onkeydown=e=>{
  if(e.code==='Space'&&!e.target.matches('button,input,select')){
    e.preventDefault();play(!playing);
  }
};
const motion=$('#motion'), slider=$('#phase');
slider.oninput=()=>{play(false);phase=slider.valueAsNumber/1000;dirty=true;};
motion.onchange=()=>{phase=0;dirty=true;};
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return;
  view.yaw-=e.movementX*.01;
  view.tilt=Math.min(1.25,Math.max(-.8,view.tilt+e.movementY*.006));dirty=true;
};
canvas.onwheel=e=>{
  e.preventDefault();view.zoom=Math.min(3,Math.max(.5,view.zoom*Math.exp(-e.deltaY*.001)));
  dirty=true;
};
new ResizeObserver(()=>dirty=true).observe(canvas);
function download(blob,name){
  const link=document.createElement('a');link.download=name;
  link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
$('#save').onclick=()=>{
  if(!rig)return;
  stage.render(motion.value,phase);
  const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;
  const g=c.getContext('2d');g.fillStyle='#e7eae6';g.fillRect(0,0,c.width,c.height);g.drawImage(canvas,0,0);
  c.toBlob(b=>download(b,'aarhus-figures.png'));
};
function recipe(){return {base:bases[opts.gender],options:opts,motion:motion.value};}
$('#recipe').onclick=()=>download(new Blob([JSON.stringify(recipe(),null,2)],{type:'application/json'}),'figure.json');
$('#copy').onclick=async e=>{
  const u=new URL(location.href);u.hash=encodeURIComponent(JSON.stringify(recipe()));
  location.hash=u.hash;
  try {await navigator.clipboard.writeText(u.href);e.target.textContent='Copied';}
  catch{e.target.textContent='Link in address bar';}
  setTimeout(()=>e.target.textContent='Copy link',1800);
};
function readRecipe(data){
  const {base,options,motion:id}=JSON.parse(data);
  if(/^(Male|Female)_Adult_\d\d$/.test(base)&&options){
    opts={...defaults};
    if(base.startsWith('Female'))Object.assign(opts,{shape:.8,finish:'flax'});
    if(base==='Male_Adult_05')opts.finish='beard';
    if(base==='Male_Adult_08')opts.finish='crop';
    if(Object.hasOwn(motions,id))motion.value=id;
    for(const [k,d] of Object.entries(defaults)){
      const v=options[k];
      if(typeof v!==typeof d)continue;
      if(typeof d==='number'){
        const [lo,hi,scale]=limits[k]||[-100,100,100];
        opts[k]=Math.max(lo/scale,Math.min(hi/scale,v));
      }
      else if(choices[k]?Object.hasOwn(choices[k],v):typeof d==='boolean'||/^#[a-f0-9]{6}$/i.test(v))opts[k]=v;
    }
    if(!options.gender&&(base.startsWith('Female')||opts.finish==='flax'))opts.gender='female';
    if(!options.hairstyle)opts.hairstyle=opts.finish==='flax'?'bun':'crop';
    if(!options.age&&opts.finish==='beard')opts.age=57;
    $('#preset').value='Custom';
  }else throw Error('Unknown figure');
}
$('#openRecipe').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
  const file=e.target.files[0];
  if(!file)return;
  try{
    if(file.size>16384)throw Error('Large file');
    readRecipe(await file.text());
    controls();if(rig){unpin();make();}
  }catch{
    $('#openRecipe').textContent='Invalid file';
    setTimeout(()=>$('#openRecipe').textContent='Open JSON',2200);
  }finally{e.target.value='';}
};
if(location.hash)try{readRecipe(decodeURIComponent(location.hash.slice(1)));}catch{ /* Keep the default figure. */ }
controls();load();
let last=0;
function tick(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(rig&&(dirty||spinning||(playing&&motion.value!=='bind'))){
    const len=rig[opts.gender].tracks[motion.value].len;
    if(playing)phase=(phase+dt*Number($('#speed').value)/len)%1;
    if(spinning)view.yaw+=dt*.68;
    stage.render(motion.value,phase);
    slider.value=phase*1000;pct(slider);$('#time').value=(phase*len).toFixed(2)+' / '+len.toFixed(2)+' s';
    dirty=false;
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
