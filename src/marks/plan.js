// The landmarks of the outer town that are built by hand: where each is, and which houses of the map it replaces. Shared by scripts/ward.mjs, which keeps those houses whole, and src/marks.js, which fetches and builds a landmark when somebody comes near.
// id: its module in this folder (or `with`, where several share one); at: its middle; r: how far it reaches; far: from how many metres away it is drawn; own: numbers in OpenStreetMap of the houses it draws itself
export const MARKS = [
  { id: 'bryggerhaven', name: 'Bryggerhaven', at: [-1160, -56], r: 60, far: 620, own: [9333262] },
  { id: 'ceres', name: 'Ceres Corner', at: [-1161, 25], r: 60, far: 620, own: [464065150] },
  { id: 'ingerslev', name: 'Ingerslevs Boulevard', at: [-690, -1262], r: 200, far: 420, own: [] },
  { id: 'lukas', name: 'Sankt Lukas Kirke', at: [-836, -1240], r: 45, far: 900, own: [109264590, 109264589] },
  { id: 'pauls', name: 'Sankt Pauls Kirke', at: [-221, -1108], r: 40, far: 900, own: [51264500, 1216733901, 1216733902, 1216999590] },
  { id: 'langenaes', name: 'Langenæs', at: [-1530, -1360], r: 215, far: 1200, own: [90377834, 8832511, 90425292] },
  { id: 'margym', name: 'Marselisborg Gymnasium', at: [-410, -1845], r: 80, far: 700, own: [348344140] },
  { id: 'hasle', name: 'Hasle Vandtårn', at: [-3207, 1532], r: 20, far: 1600, own: [87444691] },
  { id: 'kro', name: 'Sjette Frederiks Kro', at: [1400, 2364], r: 40, far: 700, own: [89495351, 89495353] },
  { id: 'christian', name: 'Christianskirken', at: [-748, 2412], r: 55, far: 1000, own: [123916881, 975313135, 1301938788, 1301938789, 1301938790, 1301938791, 1301938792, 1301938793, 1301938794, 1303050959, 1303050960, 1303050961] },
  { id: 'moellevang', name: 'Møllevangskirken', at: [-1553, 1074], r: 45, far: 1000, own: [279081419, 279081437] },
  { id: 'hasle-kirke', name: 'Hasle Kirke', at: [-2868, 1530], r: 60, far: 800, own: [87203187] },
  { id: 'aaby-kirke', name: 'Gammel Åby Kirke', at: [-2794, -1153], r: 35, far: 1000, own: [262497115] },
  { id: 'thors', name: 'Thors Mølle', at: [365, -3785], r: 45, far: 500, own: [146078606] },
  { id: 'ballehage', name: 'Ballehage Søbad', at: [1112, -3910], r: 65, far: 700, own: [423910267, 423910268, 423910269] },
  { id: 'kampen', name: 'Villa Kampen', at: [21, -2269], r: 30, far: 700, own: [517329999] },
  { id: 'frederikshoej', name: 'Frederikshøj', at: [90, -3475], r: 50, far: 600, own: [160655418, 160655431] },
  // filling stations: all by tank.js. `minor`: not counted among the landmarks
  { id: 'tank-ring', with: 'tank', minor: 1, name: 'The filling station on Nordre Ringgade', at: [528, 2109], r: 24, far: 450, own: [406846189] },
  { id: 'tank-randers', with: 'tank', minor: 1, name: 'The filling station on Randersvej', at: [-444, 2565], r: 24, far: 450, own: [345304824] },
  { id: 'tank-randers2', with: 'tank', minor: 1, name: 'The filling station on Randersvej by Stockholmsgade', at: [-489, 2647], r: 24, far: 450, own: [510624288] },
  { id: 'tank-skander', with: 'tank', minor: 1, name: 'The filling station on Skanderborgvej', at: [-1542, -1807], r: 24, far: 450, own: [492665361] },
  { id: 'tank-viby', with: 'tank', minor: 1, name: 'The filling station on Skanderborgvej in Viby', at: [-1723, -1899], r: 24, far: 450, own: [1322644482] },
  { id: 'tank-soren', with: 'tank', minor: 1, name: 'The filling station on Søren Frichs Vej', at: [-1694, -264], r: 24, far: 450, own: [1432312685] },
  { id: 'tank-frichs', with: 'tank', minor: 1, name: 'The filling station on Søren Frichs Vej in Åbyhøj', at: [-2521, -619], r: 24, far: 450, own: [508585493] },
  { id: 'tank-viborg', with: 'tank', minor: 1, name: 'The filling station on Viborgvej', at: [-2411, 999], r: 24, far: 450, own: [1336549338] },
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
  // the nine of data/references/NEXT-20.md, 31 December 2026
  { id: 'viby', name: 'Viby Torv', at: [-2835, -2935], r: 60, far: 1300, own: [142490518] },
  { id: 'volume', name: 'Volume Village', at: [-1428, -733], r: 46, far: 650, own: [1382101499] },
  { id: 'ringgadebroen', name: 'Ringgadebroen', at: [-1423, -841], r: 130, far: 800, own: [] },
  { id: 'blixens', name: 'Blixens', at: [-4516, 630], r: 60, far: 900, own: [546773105] },
  { id: 'skansen', name: 'Skansepalæet', at: [5, -1085], r: 100, far: 800, own: [107699597, 460476360, 1532100] },
  { id: 'skole', name: 'Frederiksbjerg Skole', at: [-602, -1176], r: 65, far: 800, own: [327445066] },
  { id: 'marselis', name: 'Hotel Marselis', at: [471, -3296], r: 105, far: 1300, own: [89697312, 517220329, 517220331] },
  { id: 'bunkeren', name: 'Kulturhus Bunkeren', at: [-1190, 3357], r: 62, far: 700, own: [14253138] },
  { id: 'systematic', name: 'Systematic', at: [-1870, -516], r: 45, far: 1600, own: [1220485051, 1220485052] },
  { id: 'basecamp', name: 'BaseCamp', at: [-800, 1770], r: 85, far: 1400, own: [1223407825, 1223407827, 1223407828, 1301522161, 1301522162, 1301522163, 1301522164, 1301522165] },
  { id: 'laessoe', name: 'Læssøesgades Skole', at: [-1244, -1060], r: 60, far: 800, own: [90320270, ...Array.from({ length: 36 }, (_, i) => 1262894062 + i)] },
  { id: 'dmjx', name: 'DMJX', at: [-871, 1714], r: 55, far: 900, own: [800661592, 1223405931, 1223405932, 1224436326] },
  { id: 'campus', name: 'Sports- og Kulturcampus', at: [-4510, 398], r: 95, far: 800, own: [12667531, 939029415] },
  { id: 'aabyhoej', name: 'Åbyhøj Kirke', at: [-3108, -100], r: 35, far: 1100, own: [51337772] },
  { id: 'skoejtehal', name: 'Aarhus Skøjtehal', at: [-1085, 2833], r: 80, far: 700, own: [45024409] },
  { id: 'arena', name: 'Djurslands Bank Arena', at: [-855, -2680], r: 75, far: 700, own: [1537698939, 1223875925, 1223875926, 1223875948] },
  { id: 'stakladen', name: 'Stakladen', at: [-470, 1722], r: 55, far: 600, own: [272713489, 41812705] },
  { id: 'travbane', name: 'Jydsk Væddeløbsbane', at: [-730, -2960], r: 250, far: 700, own: [142301862, 220140577, 434926174, 434926177, 434926178, 434926179, 434926181, 434926182, 1306721363, 1306721364] },
  // the seven of data/references/NEXT-20-3.md
  { id: 'amtssygehus', name: 'Aarhus Amtssygehus', at: [-1398, 337], r: 45, far: 900, own: [89042114] },
  { id: 'langenaes-kirke', name: 'Langenæs Kirke', at: [-1787, -1680], r: 42, far: 1100, own: [90368523] },
  { id: 'vestervang', name: 'Vestervang', at: [-838, 676], r: 105, far: 900, own: [78043876, 78043877, 1064902568, 1064902593, 1064902598, 1064902600, 1064902602, 1064902603] },
  { id: 'marselisborgcentret', name: 'Marselisborgcentret', at: [-1170, -1650], r: 105, far: 700, own: [486762130, 486762131, 90494936, 90494977, 90494997, 87989173] },
  { id: 'helligaand', name: 'Helligåndskirken', at: [-2482, 2690], r: 42, far: 800, own: [49777151, 49777152] },
  { id: 'fredenskirken', name: 'Fredenskirken', at: [-1480, -2985], r: 45, far: 1000, own: [87412942] },
  { id: 'kapel', name: 'Store Kapel', at: [-1797, 425], r: 40, far: 900, own: [51265303] },
  { id: 'troejborg', name: 'Trøjborg Centret', at: [271, 1854], r: 62, far: 900, own: [87984756] },
  { id: 'charlottehoej', name: 'Charlottehøj', at: [-1531, 1657], r: 32, far: 1400, own: [229669019] },
  { id: 'aabytorv', name: 'Åbyhøj Torv', at: [-2364, -49], r: 26, far: 420, own: [110443934, 1180734343] },
  { id: 'tangkrogen', name: 'Tangkrogen', at: [222, -2050], r: 115, far: 620, own: [1291648868] },
  { id: 'ole-roemer', name: 'Ole Rømer Observatoriet', at: [-885, -3149], r: 25, far: 700, own: [17946053] },
];
// Trees in rows that the map does not have but the pictures show: from, to, metres between, height
// Young trees in the square by INCUBA Next: they stand between stakes that src/marks/incuba.js draws
export const YOUNG = [[-1243, 1789.6], [-1237.2, 1784.6], [-1236.4, 1790.4], [-1246.5, 1776.5], [-1239, 1775.5], [-1231.6, 1777.8], [-1228.4, 1785], [-1229.4, 1793.5]];
// Ringgadebroen: a point on it, its heading, and how far along it the arches stand. The plain pillars of scripts/raise.mjs are left out there
export const ARCHED = { at: [-1416, -858], a: 1.96, feet: [-108, -76, -39.5, -.5, 37.5, 72.5, 97, 124] };
export const ROWS = [
  ...YOUNG.map(p => [p, [p[0] + .2, p[1]], .15, 4.6]),
  [[-760, -1264.5], [-572, -1237], 8, 9.5], [[-757, -1283], [-572, -1255.8], 8, 9.5], // the limes along Ingerslevs Boulevard
];
// Places where no cars are parked, though the map says one can: the market, as on Wednesdays and Saturdays
// Squares with slabs that the map leaves out or calls grass: in front of Storcenter Nord, and round INCUBA Next (after the photos)
export const PAVED = [[[-497.5, 1714], [-487.5, 1687.5], [-454, 1700], [-465.8, 1726.5]] /* the yard of Stakladen */, [[-1176, 1476], [-1160, 1461], [-1131, 1468], [-1126, 1482], [-1118, 1512], [-1145, 1494], [-1170, 1492]], [[-1327, 1795], [-1231, 1766], [-1216, 1812], [-1324, 1812]]];
// asphalt from edge to edge where the map has nothing or a lawn: filling stations
export const YARDS = [[[-1767.3, 429.1], [-1778.2, 449.3], [-1787.9, 444.1], [-1777, 423.9]], [[-1805.8, 414.1], [-1812.2, 426], [-1818.4, 422.7], [-1812, 410.8]] /* round Store Kapel */, [[-646, -1201], [-586, -1193.5], [-590, -1183.5], [-615, -1187], [-619, -1156.5], [-608, -1155], [-587, -1138], [-588, -1130], [-646, -1137]] /* the yard of Frederiksbjerg Skole */, [[504.5, 2101], [519.5, 2091.5], [529, 2089.5], [533, 2096], [542.5, 2112], [531, 2122], [522.5, 2128]], [[-1557.5, -1807], [-1543.5, -1791], [-1535, -1785], [-1517, -1797], [-1513, -1809], [-1524, -1823], [-1551.5, -1823]], [[-1751, -1900], [-1741, -1888], [-1724, -1885], [-1711, -1897], [-1712, -1905], [-1727, -1915.5], [-1738, -1915]], [[-2428, 1003], [-2418, 1012], [-2399, 1000.5], [-2396, 990], [-2409, 983.5]]];
// ground of gravel that the map leaves out or calls grass: the yard of Volume Village below Ringgadebroen
export const GRAVEL = [[[-1467.0, -759.0], [-1447.9, -761.8], [-1423.9, -746.9], [-1385.4, -721.6], [-1376.6, -713.3], [-1381.3, -706.8], [-1405.3, -704.5], [-1419.6, -707.0], [-1432.4, -708.2], [-1447.2, -711.6], [-1463.1, -717.1], [-1480.9, -740.1]]];
export const BARE = [...GRAVEL, [[-1766.2, 435.4], [-1772.3, 446.8], [-1785.5, 439.7], [-1779.4, 428.3]], [[-2503.1, 2671.4], [-2469.9, 2664.2], [-2460.6, 2678.5], [-2498.4, 2692.9]], [[-1512.5, -3001.2], [-1495.5, -2995.2], [-1505.6, -2966.9], [-1522.5, -2972.9]], [[-931.6, 670], [-762.5, 621.3], [-756.9, 640.5], [-926.1, 689.2]] /* before Store Kapel, Helligåndskirken, Fredenskirken and the terraces of Vestervang */, [[-955, -2905], [-955, -2840], [-900, -2795], [-560, -2825], [-485, -2880], [-482, -2930], [-540, -2985], [-640, -2972], [-880, -2924]] /* the racecourse */, [[-764.5, -1262], [-538, -1228], [-538, -1252], [-761, -1288]]];
// A house with a street through it: the pieces that stand on the ground. The rest is drawn by the landmark
export const SPLIT = { 87984756: [[[242.3, 1873.6], [225.1, 1873.5], [229, 1846], [235.5, 1846.1], [237.6, 1831.5], [252, 1833.6], [246.5, 1873.6]], [[242.3, 1873.6], [242.3, 1879.9], [228.1, 1877.7], [228.6, 1874]], [[244.2, 1828.4], [256.7, 1830.3], [255.6, 1838], [251.4, 1838], [252, 1833.6], [243.5, 1832.3]], [[257.9, 1821.5], [283.6, 1815.9], [286.4, 1829], [260.7, 1834.6]], [[283.6, 1815.9], [309.6, 1810.2], [312.4, 1823.1], [286.4, 1829]], [[257.4, 1898], [241.8, 1884.4], [242.3, 1879.9], [242.3, 1873.6], [246.5, 1873.6], [251.4, 1838], [255.6, 1838], [256.7, 1830.3], [257.9, 1821.5], [260.7, 1834.6], [286.4, 1829], [312.4, 1823.1], [309.6, 1810.2], [317, 1812.1], [315.2, 1825.3], [312.6, 1824.9], [311.2, 1835.7], [309.2, 1835.6], [308.8, 1838.8], [305.2, 1838.3], [301.5, 1864], [298.6, 1863.6], [297.6, 1870.3], [286.7, 1876.2], [282.5, 1875.5], [281, 1883], [258.9, 1887.3]]] /* Trøjborg Centret: the white block, its two halls, the two brick houses, the shops */, 78043876: [[[-928.95, 675.58], [-877.64, 660.81], [-873.96, 673.59], [-925.27, 688.36]], [[-872.43, 657.22], [-819.96, 642.11], [-815.73, 656.82], [-868.19, 671.93]], [[-815.54, 638.66], [-762.69, 623.44], [-757.88, 640.16], [-810.73, 655.38]]], 78043877: [[[-921.84, 705.69], [-867.55, 690.06], [-863.29, 704.85], [-917.58, 720.49]], [[-864.28, 689.11], [-836.8, 681.2], [-832.54, 696], [-860.02, 703.91]]], 89042114: [[[-1393.2, 300.82], [-1392.71, 332.97], [-1404.21, 333.15], [-1404.7, 301]], [[-1392.63, 337.87], [-1392.1, 372.52], [-1403.6, 372.69], [-1404.13, 338.05]]], 1064902568: [[[-836.8, 681.2], [-809.61, 673.37], [-805.34, 688.17], [-832.54, 696]], [[-806.34, 672.43], [-750.7, 656.4], [-746.44, 671.2], [-802.08, 687.23]]] /* passages: Aarhus Amtssygehus and Vestervang */, 142490518: [[[-2819, -2947.5], [-2845.2, -2967.7], [-2849.5, -2971.1], [-2837.9, -2986.1], [-2834.7, -2983.7], [-2807.3, -2962.7], [-2809.2, -2960.2]], [[-2803.1, -2968.1], [-2802.2, -2967.4], [-2783.9, -2953.3], [-2785.9, -2950.8], [-2782, -2947.8], [-2795.1, -2930.8], [-2812, -2909], [-2816.1, -2912.2], [-2818.4, -2909.3], [-2814.5, -2906.3], [-2857.9, -2850.1], [-2861.9, -2853.2], [-2863.7, -2850.9], [-2857.4, -2846.1], [-2868.1, -2832.3], [-2863.9, -2829.1], [-2874.7, -2815.1], [-2871.5, -2812.6], [-2878.5, -2803.5], [-2915, -2831.7], [-2923, -2821.3], [-2937.9, -2832.8], [-2929.8, -2843.3], [-2934, -2846.6], [-2906, -2882.8], [-2895, -2874.3], [-2859.2, -2920.8], [-2847, -2936.6], [-2860.9, -2947.3], [-2845.2, -2967.7], [-2819, -2947.5], [-2809.2, -2960.2], [-2807.3, -2962.7], [-2834.7, -2983.7], [-2829.5, -2990.5], [-2802.2, -2969.4]]] /* the tower on Viby Torv, and the centre */, 327445066: [[[-607.3, -1155.1], [-601.1, -1154.5], [-600.7, -1157.7], [-587.5, -1155.8], [-586.7, -1160.7], [-582.2, -1160.1], [-584.2, -1145.9], [-584.5, -1143.5], [-586.3, -1130.4], [-558.6, -1126.6], [-557.5, -1134.6], [-555.9, -1145.8], [-547.8, -1202.8], [-572.3, -1206.3], [-572.9, -1201.8], [-579.9, -1202.7], [-579.2, -1207.8], [-586.9, -1208.9], [-585.9, -1216.1], [-608.9, -1219.4], [-608.1, -1224.5], [-618.6, -1226], [-637.9, -1229], [-642, -1201.3], [-622.5, -1198.6], [-585.7, -1193.4], [-587.2, -1182.4], [-589, -1182.7], [-614.7, -1186.6], [-618.9, -1156.8], [-614.1, -1156.1]]] /* Frederiksbjerg Skole without what stands on columns */, 181807531: [[[530.9, 2092.9], [542.8, 2089.8], [544.1, 2094.9], [550, 2093.3], [558.1, 2107.2], [544.1, 2115.8], [541.7, 2111.8], [540.6, 2111.4], [532, 2097.2]]] /* the shop only: on the map this house covers the filling station's roof too */, 87444691: [Array.from({ length: 12 }, (_, i) => [-3207.1 + 2.6 * Math.cos(i * Math.PI / 6), 1532.4 + 2.6 * Math.sin(i * Math.PI / 6)])] /* only the stem of Hasle Vandtårn stands on the ground */, 938804799: [[[-787.0, 3082.3], [-786.1, 3075.9], [-784.2, 3070.3], [-781.4, 3065.1], [-778.4, 3060.7], [-766.6, 3067.6], [-769.5, 3073.1], [-772.4, 3078.8], [-772.8, 3083.1]], [[-786.7, 3092.1], [-787.6, 3086.1], [-787.0, 3082.3], [-772.8, 3083.1], [-773.2, 3086.0], [-772.4, 3089.7]], [[-781.5, 3106.2], [-785.2, 3098.4], [-786.7, 3092.1], [-772.4, 3089.7], [-771.5, 3093.8], [-769.7, 3097.7]], [[-781.5, 3106.2], [-769.7, 3097.7], [-767.9, 3100.4], [-763.8, 3104.5], [-773.8, 3115.4], [-777.8, 3111.0]], [[-773.8, 3115.4], [-763.8, 3104.5], [-759.5, 3107.0], [-755.2, 3109.0], [-759.2, 3122.7], [-767.5, 3119.7]], [[-759.2, 3122.7], [-755.2, 3109.0], [-749.4, 3110.0], [-743.2, 3109.4], [-740.0, 3122.4], [-748.5, 3123.9]], [[-740.0, 3122.4], [-743.2, 3109.4], [-737.0, 3107.6], [-730.7, 3104.5], [-727.3, 3100.5], [-724.8, 3093.6], [-723.0, 3086.8], [-710.6, 3088.7], [-712.0, 3096.8], [-714.6, 3103.8], [-719.7, 3110.7], [-725.3, 3115.7], [-732.4, 3119.9]]], 1117094876: [[[-2371.1, 3746.4], [-2369.3, 3747.1], [-2370, 3748.9], [-2371.8, 3748.2]]], 1099094144: [[[-2398.8, 3851.5], [-2396.9, 3852.2], [-2397.7, 3854], [-2399.5, 3853.3]]], 1256857920: [[[-1314.9, 1831.2], [-1314, 1835.6], [-1312.3, 1843.9], [-1296.7, 1840.3], [-1298.4, 1832.4], [-1299.4, 1827.3]], [[-1300.5, 1822.3], [-1301.4, 1818.2], [-1285, 1814.9], [-1270.2, 1811.9], [-1263.7, 1810.4], [-1259.4, 1809.3], [-1249.5, 1806.8], [-1255.5, 1780.5], [-1265.3, 1783.2], [-1290.7, 1789.3], [-1290, 1792.5], [-1296.5, 1794.1], [-1321.6, 1800.2], [-1318.5, 1814.6], [-1316.1, 1826.2]]], 92200114: [[[-4197.7, 173.2], [-4185.4, 175.1], [-4189.4, 200.6], [-4201.6, 198.4]], [[-4215.2, 284.3], [-4202.9, 286.2], [-4192.5, 220.3], [-4204.8, 218.3]]] };
// How many storeys the pieces of such a house have, where they differ: Archouse on Randersvej steps down
export const STEPS = { 87984756: [5.1, 3.1, 3.1, 6.5, 6.6, 1.1], 142490518: [10.66, 2.1], 327445066: [4.7], 938804799: [28, 19, 15, 13, 11, 9, 7] };
// What the pictures show of the houses round a landmark and the map does not say: a box, a kind of house, its tags
export const TAGS = [[[-1457, -761, -1435, -740], /./, { height: '5.1', 'roof:shape': 'flat', 'building:colour': '#a8662c' }] /* the wooden house of Volume Village */, [[-1415, 295, -1385, 378], /^yes$/, { height: '15.2', 'building:levels': '4', 'building:material': 'brick', 'roof:shape': 'flat' }] /* Aarhus Amtssygehus, whose pieces round the passage are new outlines */, [[-1815, -1702, -1760, -1660], /^church$/, { height: '9', 'roof:shape': 'flat' }] /* Langenæs Kirke */, [[-1256, -1069, -1240, -1053], /^school$/, { height: '19', 'building:levels': '4' }] /* Læssøesgades Skole: its landmark takes the taller parts with it, and the outline alone would be a bungalow from afar */, [[-1105, 2840, -1089, 2856], /./, { height: '9', 'building:levels': '1' }] /* the ice rink */, [[-861, -2692, -849, -2680], /./, { height: '10.4', 'building:levels': '2' }] /* the arena */, [[-472, 1724, -460, 1741], /college/, { height: '3.4', 'building:levels': '1' }] /* the link between Stakladen and the café */, [[-1882, -522, -1864, -504], /^part$/, { height: '58' }] /* Systematic's tower: its builder names 58 m, the map only 13 storeys */, [[-4530, 610, -4500, 650], /office/, { height: '17', 'building:levels': '4', 'roof:shape': 'flat', 'building:colour': '#7d766a' }] /* Blixens */, [[-1200, 3345, -1180, 3370], /yes/, { height: '7', 'building:levels': '2', 'roof:shape': 'flat', 'building:colour': '#b3b0a7' }] /* Bunkeren */, [[-1572, 1101, -1563, 1108], /church/, { height: '23', 'building:levels': '7', 'roof:shape': 'flat', 'building:colour': '#92503c' }] /* the tower of Møllevangskirken */, [[500, 2085, 560, 2120], /yes/, { height: '4.4', 'building:levels': '1', 'roof:shape': 'flat', 'building:colour': '#d6d5ce' }] /* the shop of the filling station on Nordre Ringgade */, [[-2580, 3480, -1870, 4260], /hospital/, { 'building:colour': '#9a6048', 'building:levels': '3' }], [[-4556, -56, -4499, 17], /yes/, { 'building:colour': '#8a5a48', 'building:levels': '2', 'roof:shape': 'flat' }] /* the parish wings by Gellerup Kirke */, [[-4550, -278, -4430, -70], /yes/, { 'building:colour': '#d6d5ce', height: '10.2', 'roof:shape': 'flat' }] /* City Vest: the plain one seen from afar */, [[-4500, -305, -4455, -278], /yes/, { 'building:colour': '#c9cbc9', height: '3.6', 'roof:shape': 'flat' }] /* its petrol station */, [[-760, 2940, -675, 3060], /school|yes/, { 'building:colour': '#c4a566', 'roof:shape': 'flat', 'building:levels': '2' }] /* the yellow school by the water tower on Randersvej */];
// Water's edge that is a quay or stones, though grass or sand lies behind it
export const HARD = [[400, -2060, 740, -1840]];
export const OWN = new Set(MARKS.flatMap(m => m.own));
