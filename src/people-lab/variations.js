import { cuts, styles } from './cuts.js';
import { lightweight } from './fabric.js';
import { defaults } from './person.js';

// Four skin maps share the same eye and ear layout. Hair is independent.
export const bases={male:'Male_Adult_16',female:'Female_Adult_01'};
export const finishes={fair:bases.male, flax:bases.female, crop:'Male_Adult_08', beard:'Male_Adult_05'};
export const choices={
  gender:{female:'Female',male:'Male'},
  finish:{fair:'Fair',flax:'Soft',crop:'Defined',beard:'Bearded'},
  facialHair:{clean:'Clean shaven',shadow:'Stubble',trim:'Short beard',moustache:'Moustache'},
  hairstyle:Object.fromEntries(Object.entries(cuts).map(([id,[label]])=>[id,label])),
  style:{jacket:'Zip jacket',sweater:'Crew neck',hoodie:'Hoodie',tee:'T-shirt',
    blouse:'Button blouse',cami:'Strappy top',dress:'Belted dress',sundress:'Sundress',shift:'Tiered dress',midi:'Midi dress',tank:'Tank top'},
  bottom:{trousers:'Trousers',jeans:'Jeans',shorts:'Shorts'},
  print:{solid:'Plain',stripe:'Breton stripes',dot:'Polka dots',floral:'Daisies',brush:'Brush print'},
  cut:{straight:'Straight',tapered:'Tapered',relaxed:'Relaxed'},
  frame:{oval:'Panto',square:'Rectangle',round:'Round metal'}
};
export const palettes={
  iris:['#35251b','#644234','#816343','#5a6345','#537287','#7e8580'],
  skin:['#ffffff','#fff2e3','#eec8ad','#dba384','#bd8a70','#906555'],
  hair:['#271c1b','#553d31','#834730','#a7825d','#c3a37a','#aaa59f'],
  top:['#315567','#983f31','#ccae87','#b97822','#3b5944','#853174','#dc7482','#f6f1dc'],
  pants:['#383c41','#27394c','#776857','#303e37','#b8a689','#1f2225','#456584','#87a2b3'],
  shoe:['#875237','#eee6d4','#2c2e30','#593834','#3c5a6e','#73433f'],
  cap:['#b15430','#353635','#d7bd88','#788975','#2a4157','#643744']
};

// Statistics Denmark, FOLK1A, 2025Q1, all Denmark, all marital statuses.
// First age of band, women, men. Truncated to 18–88 to match the controls.
// https://www.statbank.dk/FOLK1A
const adults=[
  [18,69437,72979], [20,185841,191772], [25,199594,207731],
  [30,202824,210409], [35,181978,188690], [40,168150,170066],
  [45,185340,184524], [50,197607,195924], [55,203975,204607],
  [60,191160,189027], [65,168331,161211], [70,154162,141383],
  [75,151922,133837], [80,106988,85744], [85,50560,35141]
];
const total=adults.reduce((sum,[,f,m])=>sum+f+m,0);
function population(o,random){
  let n=Math.floor(random()*total);
  for(let i=0;i<adults.length;i++){
    const [age,women,men]=adults[i];
    if(n<women+men){
      o.gender=n<women?'female':'male';
      o.age=age+Math.floor(random()*((adults[i+1]?.[0]??89)-age));
      break;
    }
    n-=women+men;
  }
  // SDU reported means, in cm. The bell-shaped spread is a modelling choice.
  // https://www.sdu.dk/da/delt/sif/ugens_tal/35_2016
  const centre=o.gender==='female'?167.2:181.4;
  let deviation=-6;
  for(let j=0;j<12;j++)deviation+=random();
  const cm=centre+deviation*6.8;
  o.height=Math.max(.76,Math.min(1.12,Math.round(cm/(o.gender==='female'?1.78:1.91))/100));
}

// Art direction, independent of the population counts. Keep every shade
// available and bias hair and eye swatches towards ash, blond and blue-grey.
function swatch(key,weights,random){
  let n=random()*100;
  for(let i=0;i<weights.length;i++)if((n-=weights[i])<0)return palettes[key][i];
  return palettes[key].at(-1);
}

// The rows are sculpting controls, in the order below. Each keeps a jaw,
// cheek and chin relationship while allowing a little local variation.
const traits=['face','length','cheeks','jaw','chin','brow','eyes','lids','tilt','nose','nostrils','mouth','lips','asymmetry'];
export const faces={
  female:[
    [-15,15,32,12,16,16,0,42,38,19,-8,24,7,18],
    [54,-59,68,25,-36,-23,18,6,6,-36,27,-9,45,-29],
    [-46,54,-8,-27,39,37,-12,-23,27,51,-13,15,-18,42],
    [15,11,45,-52,21,5,32,29,53,-31,-7,42,54,-54],
    [31,23,-34,59,46,-7,6,-41,-23,44,17,45,-26,24],
    [-19,-28,19,-42,-23,26,-32,45,2,-14,-32,-26,37,35],
    [45,5,65,-18,27,51,-25,7,39,34,32,17,23,-24],
    [-38,35,46,15,35,-37,33,23,-36,14,-14,-9,56,56],
    [3,-61,-6,39,-6,13,-11,53,21,-45,8,7,-23,-43],
    [-27,63,-29,-7,8,22,12,0,42,46,34,59,19,30],
    [37,-29,49,38,-42,-45,23,-24,36,-13,54,22,28,-19],
    [-51,-6,4,-33,1,-9,-7,41,-14,8,-37,-21,2,-36]
  ],
  male:[
    [21,38,34,42,24,15,-18,-27,2,38,5,15,-23,34],
    [-38,61,-22,-9,47,38,-36,16,-14,61,-28,-31,17,-22],
    [53,-44,57,51,-24,-39,23,-22,27,-13,36,39,28,21],
    [-26,-15,-24,44,20,63,-3,26,34,21,15,9,-19,-44],
    [3,25,48,-34,-22,39,33,-29,-26,-32,14,47,44,33],
    [39,53,-42,27,51,2,15,-36,8,46,43,9,-35,42],
    [-52,-41,18,-16,-33,-17,-15,33,1,-16,-29,-7,18,-17],
    [-12,9,38,3,20,45,-29,-14,33,54,11,25,37,-39],
    [28,-33,-9,67,37,51,31,34,23,-33,8,55,-16,53],
    [5,-52,63,-19,8,-15,57,1,39,7,29,3,51,-33],
    [-31,42,-8,49,28,25,7,3,-23,37,16,16,33,19],
    [65,9,18,-35,-6,-19,-13,31,-6,29,54,3,-23,-58]
  ]
};
export function identity(gender,index){
  return Object.fromEntries(traits.map((k,i)=>[k,faces[gender][index][i]/100]));
}

// Coordinated sets for warm days, light layers and colder weather. These
// are aesthetic choices. No clothing or colouring is inferred from FOLK1A.
const colours=[
  ['#24324a','#8ca1b4','#eeeae2'],['#ede6d9','#3a4b66','#755039'],
  ['#41483a','#20272b','#c4a386'],['#25262b','#545961','#f1eee8'],
  ['#687a89','#e4dcc8','#372927'],['#bb977b','#2d3542','#4a3830'],
  ['#743b43','#343438','#ece3d9'],['#ece2c9','#273b58','#f4f1ed'],
  ['#2d4b52','#847869','#241f21'],['#93928c','#293039','#e8e4da']
];
const bodies={
  female:[[-.56,-.39,-.27,-.28,-.43],[-.12,.22,-.27,-.15,-.13],[.12,-.33,-.21,.47,.12],
    [.64,.17,.48,.48,.51],[.31,-.26,.36,.19,.3],[-.19,.02,.1,-.28,-.27],[.05,-.08,-.13,.14,.27]],
  male:[[-.62,-.23,-.27,-.28,-.42],[.12,.62,-.41,-.19,.36],[.14,.18,.24,.21,.03],
    [.66,.4,.7,.33,.41],[.36,.1,.48,-.03,.22],[-.24,.31,-.16,-.13,.02],[0,0,0,0,0]]
};
const commonCuts={
  female:['pony','straight','long','low','shoulder','lob','bob','beach','curtain','tucked','long'],
  // Keep the taller quiff in the full selection only.
  male:['crop','sweep','back','curls','part','crew','fade']
};
export function randomFigure(random=Math.random,season='mixed'){
  const pick=l=>l[Math.floor(random()*l.length)];
  const range=(a,b)=>Math.round(100*(a+random()*(b-a)))/100;
  const vary=(x,d=.17)=>Math.max(-1,Math.min(1,range(x-d,x+d)));
  const o={...defaults};
  population(o,random);
  const female=o.gender==='female';
  const face=identity(o.gender,Math.floor(random()*faces[o.gender].length));
  for(const k of traits)o[k]=vary(face[k]);
  const body=pick(bodies[o.gender]);
  ['build','shoulders','waist','hips','chest'].forEach((k,i)=>o[k]=vary(body[i]));
  o.shape=vary(o.shoulders*.34-o.hips*.26);
  o.gaze=range(-.37,.37);
  o.skin=swatch('skin',[42,28,14,7,5,4],random);
  o.hair=swatch('hair',[12,31,7,29,21],random);
  o.iris=swatch('iris',[7,8,7,14,39,25],random);
  // Darker roots under lighter ends keep the highlights from washing out
  // an entire cut. The colour controls remain unrestricted in the editor.
  if(o.hair===palettes.hair[4]&&palettes.skin.indexOf(o.skin)>=3)o.hair='#694938';
  o.finish='flax';
  if(!female){
    // Reuse the fractional part so existing seeds keep their clothes,
    // complexion, hairstyle and all subsequent dye choices.
    const swatch=random()*4, growth=swatch%1;
    o.finish=['fair','crop','fair',o.age>29?'beard':'fair'][Math.floor(swatch)];
    if(o.finish!=='beard'){
      if(growth<.08&&o.age>23)o.facialHair='moustache';
      else if(growth<.25&&o.age>21)o.facialHair='trim';
      else if(growth<.54)o.facialHair='shadow';
    }
  }
  const senior=o.age>61&&random()<.53;
  o.hairstyle=pick(senior?(female?['bob','pixie','chignon','tucked','lob']:['bald','back','crop','crew']):
    random()<.55?commonCuts[o.gender]:Object.keys(styles[o.gender]));
  const weather=season==='mixed'?pick(['warm','warm','mild','mild','cool']):season;
  const light=female?['tee','blouse','cami','dress','tank','sundress','shift','midi']:['tee'];
  o.style=pick(weather==='warm'?light:weather==='cool'?['jacket','sweater','jacket','hoodie']:
    ['sweater','hoodie','jacket',female?'blouse':'tee']);
  const summer=lightweight(o.style);
  [o.top,o.pants,o.shoe]=pick(colours);
  o.bottom=pick(weather==='warm'?['shorts','trousers','jeans','jeans']:['jeans','trousers']);
  if(o.bottom==='jeans')o.pants=pick(['#243045','#405674','#6c849b','#25262b']);
  o.cut=pick(Object.keys(choices.cut));
  if(summer)o.print=pick(female?['solid','solid','solid','stripe','dot','floral','brush']:['solid','solid','stripe']);
  o.fit=range(summer?-.52:-.24,summer?.26:.51);
  o.hem=range(-.55,.59);
  o.hat=weather==='cool'&&random()<.32;
  o.cap=pick(['#34363a','#9a7660','#aca397','#4b615c']);
  o.glasses=random()<(o.age>52?.51:.23);
  o.frame=pick(Object.keys(choices.frame));
  return o;
}
