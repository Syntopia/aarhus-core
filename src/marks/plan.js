// The landmarks of the outer town that are built by hand: where each is, and which houses of the map it replaces. Shared by scripts/ward.mjs, which keeps those houses whole, and src/marks.js, which fetches and builds a landmark when somebody comes near.
// id: its module in this folder; at: its middle; r: how far it reaches; far: from how many metres away it is drawn; own: numbers in OpenStreetMap of the houses it draws itself
export const MARKS = [
  { id: 'bryggerhaven', name: 'Bryggerhaven', at: [-1160, -56], r: 60, far: 620, own: [9333262] },
  { id: 'ceres', name: 'Ceres Corner', at: [-1161, 25], r: 60, far: 620, own: [464065150] },
  { id: 'ingerslev', name: 'Ingerslevs Boulevard', at: [-690, -1262], r: 200, far: 420, own: [] },
  { id: 'lukas', name: 'Sankt Lukas Kirke', at: [-836, -1240], r: 45, far: 900, own: [109264590, 109264589] },
  { id: 'pauls', name: 'Sankt Pauls Kirke', at: [-221, -1108], r: 40, far: 900, own: [51264500, 1216733901, 1216733902, 1216999590] },
  { id: 'vandtaarn', name: 'Vandtårnet ved Ringgadebroen', at: [-1400, -1000], r: 35, far: 700, own: [90494971, 90494964] },
  { id: 'friheden', name: 'Tivoli Friheden', at: [-566, -2150], r: 180, far: 900, own: [223246188, 145039512, 915944805, 915944807, 1378266724, 1378266723] },
  { id: 'stadion', name: 'Aarhus Stadion', at: [-680, -2650], r: 150, far: 900, own: [618628988] },
  { id: 'marina', name: 'Marselisborg Lystbådehavn', at: [540, -1900], r: 200, far: 700, own: [344036549, 344036545, 344036547, 344036538, 344036552] },
  { id: 'slot', name: 'Marselisborg Slot', at: [-300, -3140], r: 90, far: 700, own: [79235183, 95073110] },
  { id: 'mindeparken', name: 'Mindeparken', at: [30, -2960], r: 260, far: 600, own: [148254169, 148254166] },
  { id: 'varna', name: 'Varna Palæet', at: [538, -3476], r: 50, far: 700, own: [144918247] },
  { id: 'bro', name: 'Den Uendelige Bro', at: [695, -3471], r: 45, far: 800, own: [] },
  { id: 'dyrehaven', name: 'Marselisborg Dyrehave', at: [570, -3870], r: 220, far: 450, own: [884155722, 1118032262] },
  { id: 'gellerup', name: 'Gellerupparken', at: [-4330, 260], r: 330, far: 900, own: [92200114, 92199824, 92199983, 92200057, 92199984, 92199829, 92199856, 92200035, 92200019] },
  { id: 'cityvest', name: 'City Vest', at: [-4494, -172], r: 115, far: 800, own: [142188282] },
  { id: 'bazar', name: 'Bazar Vest', at: [-4584, 840], r: 90, far: 600, own: [10062258] },
  { id: 'brabrand', name: 'Brabrand Sø', at: [-4560, -1180], r: 300, far: 450, own: [] },
  { id: 'rowing', name: 'Aarhus Rostadion', at: [-6205, -655], r: 115, far: 700, own: [307125261, 316093626] },
  { id: 'kirke', name: 'Gellerup Kirke', at: [-4571, -28], r: 45, far: 900, own: [90111377, 482599747, 90111358] },
  { id: 'badet', name: 'Gellerupbadet', at: [-4447, 388], r: 45, far: 700, own: [90111376] },
  { id: 'permanente', name: 'Den Permanente', at: [1500, 2310], r: 110, far: 700, own: [16171121, 16207102, 1339332715, 47293344] },
  { id: 'risskov', name: 'Bindesbøll Byen', at: [1501, 3328], r: 120, far: 700, own: [89581852, 377937140, 377937141] },
  { id: 'nord', name: 'Storcenter Nord', at: [-1175, 1605], r: 140, far: 600, own: [903155610, 903155612] },
  { id: 'incuba', name: 'INCUBA Next', at: [-1280, 1815], r: 60, far: 1100, own: [1256857920, 1300627] },
  { id: 'auh', name: 'Aarhus Universitetshospital', at: [-2350, 3800], r: 260, far: 1100, own: [5806748, 5806747, 12661718, 1099094144, 1117094876] },
  { id: 'randersvej', name: 'Vandtårnet på Randersvej', at: [-735, 3085], r: 75, far: 1100, own: [88241313, 938804799] },
];
// Trees in rows that the map does not have but the pictures show: from, to, metres between, height
// Young trees in the square by INCUBA Next: they stand between stakes that src/marks/incuba.js draws
export const YOUNG = [[-1243, 1789.6], [-1237.2, 1784.6], [-1236.4, 1790.4], [-1246.5, 1776.5], [-1239, 1775.5], [-1231.6, 1777.8], [-1228.4, 1785], [-1229.4, 1793.5]];
export const ROWS = [
  ...YOUNG.map(p => [p, [p[0] + .2, p[1]], .15, 4.6]),
  [[-760, -1264.5], [-572, -1237], 8, 9.5], [[-757, -1283], [-572, -1255.8], 8, 9.5], // the limes along Ingerslevs Boulevard
];
// Places where no cars are parked, though the map says one can: the market, as on Wednesdays and Saturdays
// Squares with slabs that the map leaves out or calls grass: in front of Storcenter Nord, and round INCUBA Next (after the photos)
export const PAVED = [[[-1176, 1476], [-1160, 1461], [-1131, 1468], [-1126, 1482], [-1118, 1512], [-1145, 1494], [-1170, 1492]], [[-1327, 1795], [-1231, 1766], [-1216, 1812], [-1324, 1812]]];
export const BARE = [[[-764.5, -1262], [-538, -1228], [-538, -1252], [-761, -1288]]];
// A house with a street through it: the pieces that stand on the ground. The rest is drawn by the landmark
export const SPLIT = { 938804799: [[[-787.0, 3082.3], [-786.1, 3075.9], [-784.2, 3070.3], [-781.4, 3065.1], [-778.4, 3060.7], [-766.6, 3067.6], [-769.5, 3073.1], [-772.4, 3078.8], [-772.8, 3083.1]], [[-786.7, 3092.1], [-787.6, 3086.1], [-787.0, 3082.3], [-772.8, 3083.1], [-773.2, 3086.0], [-772.4, 3089.7]], [[-781.5, 3106.2], [-785.2, 3098.4], [-786.7, 3092.1], [-772.4, 3089.7], [-771.5, 3093.8], [-769.7, 3097.7]], [[-781.5, 3106.2], [-769.7, 3097.7], [-767.9, 3100.4], [-763.8, 3104.5], [-773.8, 3115.4], [-777.8, 3111.0]], [[-773.8, 3115.4], [-763.8, 3104.5], [-759.5, 3107.0], [-755.2, 3109.0], [-759.2, 3122.7], [-767.5, 3119.7]], [[-759.2, 3122.7], [-755.2, 3109.0], [-749.4, 3110.0], [-743.2, 3109.4], [-740.0, 3122.4], [-748.5, 3123.9]], [[-740.0, 3122.4], [-743.2, 3109.4], [-737.0, 3107.6], [-730.7, 3104.5], [-727.3, 3100.5], [-724.8, 3093.6], [-723.0, 3086.8], [-710.6, 3088.7], [-712.0, 3096.8], [-714.6, 3103.8], [-719.7, 3110.7], [-725.3, 3115.7], [-732.4, 3119.9]]], 1117094876: [[[-2371.1, 3746.4], [-2369.3, 3747.1], [-2370, 3748.9], [-2371.8, 3748.2]]], 1099094144: [[[-2398.8, 3851.5], [-2396.9, 3852.2], [-2397.7, 3854], [-2399.5, 3853.3]]], 1256857920: [[[-1314.9, 1831.2], [-1314, 1835.6], [-1312.3, 1843.9], [-1296.7, 1840.3], [-1298.4, 1832.4], [-1299.4, 1827.3]], [[-1300.5, 1822.3], [-1301.4, 1818.2], [-1285, 1814.9], [-1270.2, 1811.9], [-1263.7, 1810.4], [-1259.4, 1809.3], [-1249.5, 1806.8], [-1255.5, 1780.5], [-1265.3, 1783.2], [-1290.7, 1789.3], [-1290, 1792.5], [-1296.5, 1794.1], [-1321.6, 1800.2], [-1318.5, 1814.6], [-1316.1, 1826.2]]], 92200114: [[[-4197.7, 173.2], [-4185.4, 175.1], [-4189.4, 200.6], [-4201.6, 198.4]], [[-4215.2, 284.3], [-4202.9, 286.2], [-4192.5, 220.3], [-4204.8, 218.3]]] };
// How many storeys the pieces of such a house have, where they differ: Archouse on Randersvej steps down
export const STEPS = { 938804799: [28, 19, 15, 13, 11, 9, 7] };
// What the pictures show of the houses round a landmark and the map does not say: a box, a kind of house, its tags
export const TAGS = [[[-2580, 3480, -1870, 4260], /hospital/, { 'building:colour': '#9a6048', 'building:levels': '3' }], [[-4556, -56, -4499, 17], /yes/, { 'building:colour': '#8a5a48', 'building:levels': '2', 'roof:shape': 'flat' }] /* the parish wings by Gellerup Kirke */, [[-4550, -278, -4430, -70], /yes/, { 'building:colour': '#d6d5ce', height: '10.2', 'roof:shape': 'flat' }] /* City Vest: the plain one seen from afar */, [[-4500, -305, -4455, -278], /yes/, { 'building:colour': '#c9cbc9', height: '3.6', 'roof:shape': 'flat' }] /* its petrol station */, [[-760, 2940, -675, 3060], /school|yes/, { 'building:colour': '#c4a566', 'roof:shape': 'flat', 'building:levels': '2' }] /* the yellow school by the water tower on Randersvej */];
// Water's edge that is a quay or stones, though grass or sand lies behind it
export const HARD = [[400, -2060, 740, -1840]];
export const OWN = new Set(MARKS.flatMap(m => m.own));
