// What is behind the glass. No room is built: for each pixel of a window the shader follows the line of sight into an imagined room,
// meets its floor, ceiling and walls, and on the way the pictures of goods, furniture and people standing at different depths.
// The pictures come from public/goods (made by scripts/bake-goods.js). The glass itself mirrors the houses across the street.
import { SMASHED, broken } from './shatter.js';
import { asset } from './unpack.js';
import * as THREE from 'three';
import { free, halvedData, lean } from './lean.js';
import { W, NOISE, WET, CURTAIN } from './weather.js';
const CELL = 512, COLS = 8, N = 64, FIRST = 48;
// The people stand on a sheet that windowfolk.js draws for every picture: who walks past, how many sit, and the sheet's measures in metres
export const FOLK = { who: [0, 4, 2, 7, 5], SEATED: 6, CELL: 1.05, WIDE: 1.68, HIGH: 2.1 };
// width in metres of the square that each picture shows
const SIZES = [...Array(12).fill(2), 2.1, 2.1, 1.8, 1.7, 1.3, 1.3, 1.8, 1.5, 1.4, 1.4, 1.4, 1.3, 1.4, 1.3, 1.3, 1, 1.9, .9, 1.2, 1, 1.5, 1.1, 2.2, 2.1, 1.3, .9, ...Array(10).fill(2.6), ...Array(10).fill(2), ...Array(6).fill(2.6)]; // from FIRST on: ten more mannequins, six more café walls
const I = { doll: 0, guest: 6, pair: 12, pair2: 13, rail: 14, folded: 15, shoes: 16, bags: 17, chair: 18, plant: 19, flowers: 20, cakes: 21, bread: 22, wine: 23, books: 24, pots: 25, sale: 26, bar: 28, gold: 29, toys: 30, specs: 31, barber: 32, gifts: 33, sofa: 34, table: 35, sport: 36, jars: 37, wBooks: 38, wClothes: 39, wBar: 40, wFood: 41, wShoes: 42, wCafe: 43, wPanel: 44, wGifts: 45, wLiving: 46, wKitchen: 47 };
// front row, middle rows, the two wall choices, width of a place in front, height of the display floor, warmth, pendant lamps, how dim, width of a place behind
const K = [
  ['clothes', [I.doll, I.doll, I.doll, I.rail], [I.rail, I.folded, I.guest, I.rail], I.wClothes, I.wClothes, .95, .42, .35, 0, 0, 1.9],
  ['shoes', [I.shoes, I.bags, I.shoes, I.bags], [I.folded, I.guest, I.chair, I.shoes], I.wShoes, I.wShoes, 1.3, .42, .35, 0, 0, 1.8],
  ['cafe', [I.pair, I.pair2, I.pair, I.plant], [I.bar, I.guest, I.pair2, I.bar], I.wCafe, I.wCafe, 2.1, .1, .75, 1, .1, 1.95],
  ['restaurant', [I.table, I.pair, I.table, I.pair2], [I.table, I.guest, I.pair, I.table], I.wPanel, I.wBar, 2.1, .1, .85, 1, .3, 2.1],
  ['bar', [I.pair2, I.plant, I.pair, I.table], [I.guest, I.pair, I.guest, I.table], I.wBar, I.wBar, 2.1, .1, 1, 1, .45, 1.8],
  ['bakery', [I.cakes, I.bread, I.cakes, I.bread], [I.bar, I.guest, I.bar, I.bread], I.wCafe, I.wGifts, 1.4, .42, .8, 1, 0, 1.95],
  ['books', [I.books, I.books, I.gifts, I.books], [I.books, I.guest, I.books, I.chair], I.wBooks, I.wBooks, 1.4, .3, .55, 0, .05, 1.8],
  ['food', [I.sale, I.wine, I.bread, I.flowers], [I.guest, I.bread, I.wine, I.guest], I.wFood, I.wFood, 1.4, .3, .1, 0, 0, 1.6],
  ['wine', [I.wine, I.wine, I.gifts, I.wine], [I.wine, I.guest, I.table, I.wine], I.wBar, I.wBar, 1.35, .42, .8, 0, .2, 2],
  ['beauty', [I.jars, I.plant, I.jars, I.jars], [I.barber, I.barber, I.guest, I.barber], I.wGifts, I.wPanel, 1.4, .72, .3, 0, 0, 1.6],
  ['gold', [I.gold, I.gold, I.gold, I.gold], [I.guest, I.gold, I.plant, I.guest], I.wPanel, I.wGifts, .95, .85, .5, 0, .05, 1.9],
  ['specs', [I.specs, I.specs, I.jars, I.specs], [I.guest, I.specs, I.chair, I.guest], I.wGifts, I.wGifts, 1.05, .5, .15, 0, 0, 1.8],
  ['office', [I.plant, -1, -1, -1], [I.chair, I.guest, I.table, I.guest], I.wPanel, I.wLiving, 1.7, .1, .2, 0, .15, 2.1],
  ['furniture', [I.chair, I.pots, I.sofa, I.pots], [I.sofa, I.table, I.chair, I.guest], I.wGifts, I.wLiving, 2.2, .2, .6, 1, 0, 2.2],
  ['gifts', [I.toys, I.gifts, I.pots, I.toys], [I.books, I.guest, I.folded, I.pots], I.wGifts, I.wGifts, 1.25, .5, .5, 0, 0, 1.7],
  ['home', [I.plant, -1, -1, I.pots], [I.chair, I.sofa, I.table, I.guest], I.wLiving, I.wKitchen, 1, 0, .8, 1, .1, 2.2],
  ['sport', [I.sport, I.doll, I.sport, I.doll], [I.rail, I.guest, I.folded, I.rail], I.wShoes, I.wClothes, 1.3, .42, .1, 0, 0, 1.9],
  ['pharmacy', [I.jars, I.jars, I.plant, I.jars], [I.guest, I.jars, I.guest, I.jars], I.wGifts, I.wFood, 1.3, .7, .15, 0, 0, 1.6],
  ['flowers', [I.flowers, I.plant, I.flowers, I.flowers], [I.flowers, I.guest, I.plant, I.flowers], I.wGifts, I.wKitchen, 1.5, .3, .3, 0, 0, 1.6],
];
export const ROOM = Object.fromEntries(K.map((k, i) => [k[0], i])), STEP = .025; // a window's layer number is PARTS + kind * STEP
// from the shop types of OpenStreetMap to a kind of room
// every lit shop window [ax, ay, bx, by, nx, ny, kind, high above the ground], for the light it throws on the street (light.js)
export const SHOPS = [];
export const glow = k => { const [, , , , , , , warm, , dim] = K[k]; return [1, .86 - .2 * warm, .66 - .34 * warm, 1 - .45 * dim]; };
export function shopRoom(t, r = 0) {
  const m = [['bakery', /bakery|pastry|chocolate|ice_cream|confection/], ['cafe', /cafe|coffee|tea$/], ['restaurant', /restaurant|fast_food|deli|hotel/], ['bar', /bar$|pub|nightclub|tobacco|e-cig/], ['sport', /sport|outdoor|fishing|bicycle|rental/], ['shoes', /shoe|bag|leather/], ['clothes', /cloth|fashion|boutique|tailor|sewing|fabric|second_hand|charity|dry_clean/], ['wine', /wine|alcohol/], ['books', /book|music|art$|collector|copyshop|photo/], ['food', /super|conven|butcher|cheese|greengrocer|kiosk|nutrition|variety/], ['pharmacy', /chemist|pharm|cosmetic|perfum/], ['beauty', /hair|beauty|massage|tattoo|erotic/], ['gold', /jewel|watch/], ['specs', /optic|hearing|mobile|telecom|electronic|hifi/], ['furniture', /furniture|interior|houseware|kitchen|carpet|bath|tiles|appliance|doityour/], ['flowers', /florist|garden/], ['gifts', /gift|toy|game|craft|pottery|fairtrade|pet|department/], ['office', /bank|agent|estate|ticket|theatre|cinema|funeral|travel/]].find(([, q]) => q.test(t));
  return ROOM[m ? m[0] : ['clothes', 'gifts', 'furniture', 'office'][r * 4 | 0]];
}
const V4 = f => ({ value: K.map(k => new THREE.Vector4(...f(k))) }), blank = new THREE.DataArrayTexture(new Uint8Array(4 * N), 1, 1, N); blank.needsUpdate = true;
export const R = { uRoomLayers: { value: 3 }, uGoods: { value: blank }, uGS: { value: SIZES }, uRF: V4(k => k[1]), uRM: V4(k => k[2]), uRW: V4(k => [k[3], k[4], k[5], k[6]]), uRL: V4(k => k.slice(7)), uPeople: { value: null }, uWalk: { value: FOLK.who.map(() => new THREE.Vector2(1.4, 1)) }, uFolk: { value: 0 /* -1: nobody, 1: on the sheet, 2: the new people */ }, uGlass: { value: 1 }, uRooms: { value: 1 }, ...broken };

// needs NOISE and WET (weather.js) before it
export const ROOMS = `
uniform int uRoomLayers;
uniform mediump sampler2DArray uGoods;uniform float uGS[${N}],uFolk,uGlass,uRooms;uniform sampler2D uPeople;uniform vec2 uWalk[5];uniform vec4 uRF[${K.length}],uRM[${K.length}],uRW[${K.length}],uRL[${K.length}];
vec4 good(float L,vec2 q,float turn,float fp){float s=uGS[int(L+.5)];vec2 u=vec2(q.x*turn/s+.5,q.y/s);if(u.x<=0.||u.x>=1.||u.y<=0.||u.y>=1.)return vec4(0.);return textureLod(uGoods,vec3(u,L),clamp(log2(fp*float(textureSize(uGoods,0).x)/s)-.25,0.,7.));}
// a person from the sheet: at = the middle of their place on it, in metres, row = 0 walking, 1 standing, 2 sitting, wide = half the place. q = metres from between the feet
// Give the occupants of each window their own proportions and dyes without
// a mesh per room. Keep seats and tables at a fixed height.
vec4 folk(float at,float row,float wide,vec2 q,float turn,float fp,float seed){
if(uFolk>1.5 && row<1.5)q*=vec2(.90+.20*h11(seed),.96+.08*h11(seed*3.1));
float x=q.x*turn;if(abs(x)>=wide-.01||q.y<=.006||q.y>=2.08)return vec4(0.);vec4 b=textureLod(uPeople,vec2((at+x)/8.4,(row+q.y/2.1)/3.),clamp(log2(fp*float(textureSize(uPeople,0).x)/8.4)-.4,0.,4.));if(uFolk>1.5 && q.y>.77 && q.y<1.41-.37*step(1.5,row)){
  vec3 dye=vec3(h11(seed*2.9),h11(seed*4.1),h11(seed*5.7));
  b.rgb*=.55+.9*dye;
}
return vec4(b.rgb/max(b.a,.02),b.a);}
// one row of things (mannequins: sixteen outfits, each window goes through them with its own odd step, so neighbours differ): the row is divided into places, chance decides what stands in each.
// Wide places, where people sit and stand, are fitted between the side walls (wall = how far they stand outside the pane, and from each other), so that no wall cuts anybody in half
vec4 row(vec4 list,float w,vec2 wall,vec2 q,float base,float sd,float fp,float full){float x=q.x/w+h11(sd*3.3);if(w>1.55){w=wall.y/max(1.,floor(wall.y/w));x=(q.x+wall.x)/w;}float i=floor(x);if(h11(i*3.17+sd*1.31)>full)return vec4(0.);float L=list[int(h11(i*7.7+sd*2.1+.5)*3.999)],r=h11(sd*1.7+i*1.9);if(L<0.)return vec4(0.);if(L<6.){L=mod((i+floor(h11(sd*4.7)*16.))*(3.+2.*floor(h11(sd*8.3+.6)*6.)),16.);if(L>5.5)L+=${FIRST - 6}.;}else if(L<12.)L=6.+mod(i+floor(h11(sd*2.9)*6.),6.);
if(L>5.5&&L<13.5&&uFolk<-.5)return vec4(0.);if(L>5.5&&L<13.5&&uFolk>.5){float x0=(fract(x)-.5)*w;vec2 p=vec2(x0,q.y-base);if(L<11.5){float j=mod(3.*i+floor(h11(sd*2.9)*7.999),8.);return folk((j+.5)*1.05,1.,.525,vec2(x0+(r-.5)*max(0.,w-1.05)*.5,p.y),r>.5?-1.:1.,fp,sd+i*1.73);} // somebody waits, talks or phones
float j=mod(2.*i+floor(h11(sd*2.3)*5.999),6.),k=mod(j+1.,6.); /* neighbours are never the same */ bool right=x0>0.;return folk(((right?k:j)+.5)*1.05,2.,.535,vec2(x0-(right?.525:-.525),p.y),right?-1.:1.,fp,sd+i*3.7+(right?.27:.0));} // two at a table
float turn=(L>22.5&&L<24.5)||(L>25.5&&L<26.5)?1.:r>.5?-1.:1.;return good(L,vec2((fract(x)-.5)*w+(r-.5)*max(0.,w-uGS[int(L+.5)])*.5,q.y-base),turn,fp);}
// somebody who walks through the room, now and then: in through the door in one side wall, out through the other (E = how far the walls stand outside the pane). The feet follow the way walked
vec4 passer(vec2 p,vec2 z,float E,float lo,float sd,float fp,bool home){if(uFolk<-.5)return vec4(0.);float P=home?41.:17.+14.*h11(sd*1.9),n=wTime/P+h11(sd*4.3),k=floor(n),h=h11(k*2.3+sd*1.7);if(h>(home?.4:.72))return vec4(0.);float v=.72+.3*h11(k+sd),x=fract(n)*P*v-E-.9,to=h11(k*5.1+sd)>.5?1.:-1.;
if(uFolk>.5){float j=min(4.,floor(h11(k*3.7+sd*2.2)*5.));vec2 g=uWalk[int(j)];x=fract(n)*P*g.y+g.x*(fract((k-h11(sd*4.3))*P*g.y/g.x)-3.);/* everybody of one kind is in step with the sheet, so they set out where that step falls */if(x>z.x+E+.9)return vec4(0.);return folk((j+.5)*1.68,0.,.84,vec2(p.x-(to<0.?z.x-x:x),p.y-lo),to,fp,sd+k*2.2);}
if(x>z.x+E+.9)return vec4(0.);if(to<0.)x=z.x-x;float s=x*4.2;return good(6.+floor(h11(k*3.7+sd*2.2)*5.99),vec2(p.x-x+.018*sin(s)*(p.y-lo),p.y-lo-.022*abs(cos(s))),to,fp);}
vec3 boards(vec2 p,float sd){float h=h11(sd*2.9);vec3 c=h<.5?mix(vec3(.30,.18,.10),vec3(.46,.33,.21),h*2.):mix(vec3(.30,.29,.28),vec3(.52,.50,.46),h*2.-1.);return c*(h<.5?.8+.35*h21(vec2(floor(p.x*7.),floor(p.y*.7+h21(vec2(floor(p.x*7.),3.))))):.93+.1*step(.5,fract((floor(p.x*2.)+floor(p.y*2.))*.5)));}
// o = where the line of sight passes the glass (metres from its lower left corner), d = its direction per metre of depth
vec3 room(vec2 o,vec3 d,vec2 z,int k,float sd,float fp,float reach){
bool home=k==${ROOM.home};vec4 W4=uRW[k],L4=uRL[k];float s0=floor(sd),h=h11(s0*1.13+.7),D=home?3.4+1.2*h:4.2+1.8*h,lo=home?-.85:-.02,hi=home?z.y+.42:max(z.y+.12,2.9),E=home?1.1:.55,deck=W4.w;
float tx=d.x>0.?(z.x+E-o.x)/max(d.x,1e-4):(-E-o.x)/min(d.x,-1e-4),ty=d.y>0.?(hi-o.y)/max(d.y,1e-4):(lo-o.y)/min(d.y,-1e-4),t=min(D,min(tx,ty));vec3 c;if(!home&&o.y<deck){float e=deck-o.y;return mix(vec3(.60,.57,.52),boards(o.xy,s0+4.),step(.5,h))*(.62+.3*smoothstep(deck,0.,e))*(1.-.45*smoothstep(.03,.045,e)*smoothstep(.075,.06,e));}
float dk=!home&&d.y<0.?(deck-o.y)/d.y:99.;bool onDeck=dk<1.05&&dk<t;if(onDeck)t=dk;vec3 q=vec3(o,0.)+d*t;float g=fp*(1.+t*reach),g2=home?1.9:2.45;vec2 gap=vec2(abs(q.z-g2),q.y-lo);bool door=t==tx&&gap.x<.48&&gap.y<2.12; // the doorway in each side wall, where people come and go
vec3 wall=home?mix(vec3(.62,.58,.50),vec3(.40)+.22*cos(6.283*(h+vec3(0.,.3,.6))),.35+.4*h11(s0*7.1)):mix(vec3(.62,.60,.56),vec3(.35,.33,.30),L4.z);
if(onDeck)c=mix(vec3(.62,.59,.54),boards(q.xz,s0+4.),step(.5,h));
else if(t==ty){if(d.y>0.){c=vec3(home?.62:.5);vec2 f=fract(q.xz*vec2(.9,.8))-.5;if(!home)c+=vec3(5.)*smoothstep(.09,.06,length(f))*(1.-L4.z);}else c=boards(q.xz,s0)*(1.-.4*exp(-abs(q.z-2.)*4.));}
else if(door){float up=(d.y<0.?-gap.y:2.12-gap.y)/(d.y<0.?min(d.y,-1e-4):max(d.y,1e-4)),back=g2+.48-q.z;c=(up<back&&d.y<0.?vec3(.30,.22,.15):mix(wall,vec3(.42,.36,.29),.6))*.42*exp(-1.1*abs(d.x)*min(up,back));} // a passage that fades into the dark
else if(t==tx&&gap.x<.56&&gap.y<2.2)c=mix(wall,vec3(.72,.69,.64),.7)*.8;
else{ // read from inside the room: on the right wall the way in runs to the left, or its lettering is mirrored
float side=t==tx?1.:0.,u=(side>.5?(d.x>0.?-q.z:q.z+.3):q.x)/2.6+h11(s0*5.3),v=(q.y-lo)/2.6,L=h11(s0*3.9+side*2.)<.5?W4.x:W4.y,m=h11(s0*6.1+.3);if(L==${I.wCafe}.)L=m<.143?L:${FIRST + 10}.+floor((m-.143)*7.);else if(k==${ROOM.restaurant}&&L==${I.wPanel}.&&m>.3)L=m<.55?${FIRST + 12}.:m<.8?${FIRST + 13}.:${FIRST + 15}.;c=wall;bool art=v<1.&&(!home||side<.5&&h11(s0*9.7)<.75);if(art)c=textureLod(uGoods,vec3(fract(u),v,L),clamp(log2(g*float(textureSize(uGoods,0).x)/2.6)-.25,0.,7.)).rgb*(home?mix(vec3(1.),wall*1.6,.45):vec3(1.));c*=side>.5?.78:1.;c*=.72+.28*smoothstep(0.,.5,min(min(q.x+E,z.x+E-q.x),q.y-lo));}
c*=mix(1.,home?.62:.72,t/D);
// Keep all three layers, back to front. A uniform bound discourages the
// driver from unrolling the whole furniture and people loop at compile time.
for(int i=0;i<uRoomLayers;i++){if(i==1&&(g2<t||door)){vec2 p=o+d.xy*g2;vec4 b=passer(p,z,E,lo,s0+3.7,fp*(1.+g2*reach),home);c=mix(c,b.rgb*.95*exp(-1.3*max(0.,abs(p.x-z.x*.5)-z.x*.5-E)),b.a);}float a=home?(i==0?2.3:i==1?1.5:.22):(i==0?3.1:i==1?1.9:.55);if(a>=t)continue;vec2 p=o+d.xy*a;float e=fp*(1.+a*reach);vec4 b;
// Select each layer's inputs before calling row. Four call sites in this loop
// made the city and glass shaders expensive for the Direct3D compiler to optimise.
if(home&&i==1)continue; // only the passer above occupies this layer at home
bool front=i==2;
float width=front?(home?1.05:W4.z):(home?2.2:L4.w);
float seed=front?(home?sd:s0)+3.:s0+7.+float(i)*5.;
float full=front?(home?.5:.94):(i==0?.8:.55);
b=row(front?uRF[k]:uRM[k],width,vec2(E,z.x+2.*E),p,front?(home?0.:deck):lo,seed,home&&front?e*2.1:e,full);
c=mix(c,b.rgb*mix(1.06,.8,a/D),b.a);}
if(L4.y>.5){float a=home?1.7:1.35;if(a<t){vec2 p=o+d.xy*a;float w=home?2.6:1.25,x=p.x/w+h;vec4 b=good(27.,vec2((fract(x)-.5)*w,p.y-(home?hi-.85:max(z.y-.75,1.95))),1.,fp*(1.+a*reach));c=mix(c,b.rgb*(1.+3.*smoothstep(.75,.95,b.r)),b.a);vec2 y=vec2((fract(x)-.5)*w,p.y-(home?hi-.62:max(z.y-.52,2.18)));c+=vec3(1.,.72,.4)*.10*exp(-dot(y,y)*7.);}}
return c*mix(vec3(1.),vec3(1.12,.95,.72),L4.x*.7);}
// what a pane mirrors: the ground, the house across the street with its windows, or the sky
vec3 paneTown(vec3 p,vec3 r){vec3 sky=mix(wLow,wTop,smoothstep(0.,.7,r.y))*(.85+.3*vn(r.xz/(abs(r.y)+.25)*2.));float f=length(r.xz),k=r.y/max(f,.001);if(k>4.)return sky;vec2 d=r.xz/max(f,.001);float t=2.2;
for(int i=0;i<13;i++){float y=p.y+t*k;if(y<.05)return mix(wLow,wTop,.5)*.42*(1.-.45*wWet)+wNight*vec3(.05,.035,.02);vec2 q=p.xz+d*t,u=wUv(q);if(!wIn(q)||t>90.)break;float s=texture2D(wField,u).r*15.94-8.;if(s<.2){vec4 b=texture2D(wTown,u);if(b.a*64.>y){
vec2 gr=vec2(texture2D(wField,wUv(q+vec2(1.5,0.))).r-texture2D(wField,wUv(q-vec2(1.5,0.))).r,texture2D(wField,wUv(q+vec2(0.,1.5))).r-texture2D(wField,wUv(q-vec2(0.,1.5))).r);float an=floor(atan(gr.y,gr.x+1e-5)*2.5465+.5)/2.5465;vec2 c=vec2(dot(q,vec2(-sin(an),cos(an)))*.42,y/3.3),g=abs(fract(c)-.5);float w=smoothstep(.27,.21,g.x)*smoothstep(.3,.24,g.y)*smoothstep(75.,30.,t),h=h21(floor(c));vec3 a=pow(b.rgb,vec3(2.2))*wLit;a=mix(a,wLow*.2,w*.8);a+=wNight*vec3(1.,.66,.34)*(w*step(.6,h)*.5+smoothstep(3.6,2.6,y)*step(.4,h21(floor(q*.16)))*.45);return mix(a,wLow,smoothstep(30.,110.,t)*.6);}t+=1.7;}else t+=max(s*.96,.6);}return sky;}
${SMASHED}// all light that leaves a pane. l = place in it 0..1, z = size, cu = curtain, on = lamp lit
vec3 pane(vec3 p,vec3 n,vec2 l,vec2 z,int k,float sd,float on,vec4 cu,float fp){vec3 v=p-cameraPosition;float far=length(v);v/=far;float cs=max(-dot(v,n),.05);vec3 side=normalize(vec3(n.z,0.,-n.x)),d=vec3(dot(v,side),v.y,cs)/cs;bool dark=k<0,home=k==${ROOM.home},shop=!home&&!dark&&k!=${ROOM.office};k=max(k,0);float dim=uRL[k].z;
vec3 c=vec3(dark?.012:.03);
if(!dark&&cu.a<.99){
#ifndef NO_ROOMS
if(uRooms>.5)c=room(l*z,d,z,k,sd,fp,1./(cs*far));else
#endif
// Without rooms (Low): after dark a plain lit wall, brighter towards the ceiling, so that shops and homes do not lie black. By day the pane stays dark and only mirrors.
{float h=h11(floor(sd)*1.13+.7);c=mix(c,mix(vec3(.95,.70,.42),vec3(.92,.84,.68),h)*(home?.75:1.-.3*dim)*(mix(.32,1.,l.y*l.y)+.7*smoothstep(.8,1.,l.y)),wNight);}}
vec3 lamp=mix(vec3(1.,.70,.40),vec3(1.,.88,.72),h11(sd*3.7));float day=(home?.13:shop?.50-.25*dim:.24)*mix(1.,.6,1.-min(wLit,1.));c*=mix(vec3(day),lamp*(home?.34:.46-.16*dim)*(home||!shop?mix(.03,1.,on):mix(.25,1.,on)),wNight);
c=mix(c,cu.rgb*lamp*(.5+.25*l.y)*on*wNight,cu.a);
// each pane sits a little differently in its frame, and old glass is not quite flat
float f0=dark||k==${ROOM.office}?.30:h11(floor(sd)*.37+n.x)>.72?.20:.075;
#ifdef COAT
f0=COAT.a;
#endif
float F=f0+(1.-f0)*pow(1.-cs,5.);vec2 w=(vec2(h11(floor(l.x*2.)+sd),h11(floor(l.y*2.)+sd*1.9))-.5)*.035+(vec2(vn(l*z*1.7+sd),vn(l*z*1.7+sd+7.))-.5)*(home?.022:.008);vec3 r=reflect(v,normalize(n+side*w.x+vec3(0.,w.y,0.)));
vec2 smash=uBrokeN>0?smashed(p,n,side,l*z,z,fp):vec2(0.);if(smash.x>.99)return c*1.05;F*=1.-smash.x;c=mix(c,mix(vec3(dot(wLow+wTop,vec3(.33))),wLow+wTop,.25)*.42*vec3(.94,1.,.97)+wNight*lamp*.12,smash.y*.85);
c=c*(1.-F)+paneTown(p+n*(.4+max(0.,.4-(texture2D(wField,wUv(p.xz+n.xz*.4)).r*15.94-8.))),r)*min(F*uGlass,1.);
#ifdef COAT
c*=COAT.rgb;
#endif
return c;}
`;
export async function cutGoods() { // runs in a worker (build.js)
  const pix = async f => { const i = await createImageBitmap(await (await fetch(asset(f))).blob()), g = new OffscreenCanvas(i.width, i.height).getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g; };
  const [a, b] = await Promise.all([pix('/goods/goods.webp'), pix('/goods/goods-mask.webp')]), out = new Uint8Array(CELL * CELL * 4 * N), row = CELL * 4;
  for (let n = 0; n < N; n++) { const x = n % COLS * CELL, y = Math.floor(n / COLS) * CELL, p = a.getImageData(x, y, CELL, CELL).data, q = b.getImageData(x, y, CELL, CELL).data; for (let i = 0; i < q.length; i += 4) p[i + 3] = q[i]; for (let j = 0; j < CELL; j++) out.set(p.subarray(j * row, (j + 1) * row), (n * CELL + CELL - 1 - j) * row); }
  return halvedData(out, CELL);
}
export function setGoods(out) { const cell = lean.on ? CELL / lean.k : CELL, t = new THREE.DataArrayTexture(out, cell, cell, N); t.onUpdate = () => { free(t.image.data); t.image.data = null; t.source.dataReady = false; }; /* the copy in ordinary memory is let go */ t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; R.uGoods.value = t; }
// a mesh of panes for the hand-made houses: [4 corners, normal, seed 0..1 (above .58 = lamp lit at night), size for curtains or 0,0, kind of room; MIRROR = dark glass only]
export const MIRROR = -1;
// coat: glass with a mirroring coat, [red, green, blue, how much it mirrors seen straight on]
export function paneMesh(glass, coat) {
    for (const [a, b, , , n, , z = [0, 0], room] of glass) if (room >= 0 && room !== ROOM.home && !z[0] && a[1] < 2.2 && Math.hypot(a[0] - b[0], a[2] - b[2]) > .8) SHOPS.push([a[0], -a[2], b[0], -b[2], n[0], -n[2], room, a[1] > 1]);
    const g = new THREE.BufferGeometry(), P = [], N = [], K = [], I = [], Q = [], S = [], len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    glass.forEach(([a, b, c, d, n, k, z = [0, 0], room], i) => { const w = len(a, b), h = len(b, c); for (const p of [[0, 0], [1, 0], [1, 1], [0, 1]]) { Q.push(...p, ...z); S.push(w, h, room ?? (z[0] ? ROOM.home : ROOM.office)); } P.push(...a, ...b, ...c, ...d); for (let q = 0; q < 4; q++) { N.push(...n); K.push(k); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aLit', new THREE.Float32BufferAttribute(K, 1)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 4)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 3)); g.setIndex(I);
    const m = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: .06, metalness: 0 }); if (coat) m.defines.COAT = `vec4(${coat.map(v => v.toFixed(3))})`; m.onBeforeCompile = s => { Object.assign(s.uniforms, W, R); s.vertexShader = 'attribute float aLit;attribute vec4 aQ;attribute vec3 aS;flat varying float vLit;varying vec4 vQ;flat varying vec3 vS;varying vec3 vPw,vNw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=aLit;vQ=aQ;vS=aS;vPw=(modelMatrix*vec4(position,1.)).xyz;vNw=normal;');
      s.fragmentShader = 'precision highp sampler2DArray;flat varying float vLit;varying vec4 vQ;flat varying vec3 vS;varying vec3 vPw,vNw;vec4 cu;' + NOISE + WET + CURTAIN + ROOMS + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ncu=vQ.z>.01?curtain(vQ.xy,vQ.zw,vLit*61.):vec4(0.);diffuseColor.rgb=cu.rgb*.42*cu.a;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectSpecular*=0.;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=pane(vPw,normalize(vNw),vQ.xy,vS.xy,int(floor(vS.z+.5)),vLit*97.,step(.58,vLit),cu,sqrt(length(dFdx(vPw))*length(dFdy(vPw))));').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a=2.; // what is seen lies behind the pane, see taa.js'); }; const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; /* a house is not hollow: without this the sun shone through it and only the frames gave a shadow */ return q;
}
