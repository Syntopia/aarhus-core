// Twenty-seven named places of the inner town that are built by hand once the town stands: which houses of the map each draws, its middle, and how far it reaches. `tall` is what flying should meet and the map does not know.
const run = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const NAMED = {
  mejlborg: { ids: [636008744], at: [477, 664], r: 50 },
  toldboden: { ids: [...run(1013135423, 1013135441), ...run(1013135443, 1013135448), 1013135450, ...run(1013135454, 1013135469)], at: [348, -48], r: 60 },
  europahuset: { ids: [109331291, 231542854], at: [303, -217], r: 40 },
  ridehuset: { ids: [143718413, 269481854, 269481856, 269481858, 269481860], at: [-354, -330], r: 45 },
  politi: { ids: [107363070], at: [198, -363], r: 60 },
  smykkeskrinet: { ids: [87949216], at: [-443, -144], r: 30 },
  retten: { ids: [269772863, 269772866, 269772868, 269772871, 269772873], at: [-410, -205], r: 35 },
  ceres: { ids: [464614958, 464065144], at: [-1022, -132], r: 45 },
  scandinavian: { ids: [254070020, 254070021, 254070023, 254070025, 254070026, 254070028, 254070029, 254070030, 1110266089, ...run(1225417374, 1225417378)], at: [-670, -395], r: 155 },
  badeanstalt: { ids: [307454908], at: [238, -482], r: 40 },
  kloster: { ids: [...run(268090389, 268090397), 1009083724, 1009083729], at: [-155, 248], r: 45 },
  brandstation: { ids: [269125302, 269125303, 269125304, 269125305, 269125306, 269125307, 269125310, 269125311, 269125313, 269125315, 269125317, 269125318, ...run(269125320, 269125323)], at: [-289, 596], r: 30 },
  pakhus: { ids: [231431314], at: [357, -126], r: 27 },
  godsbanen: { ids: [...run(1414633030, 1414633035), 1414825209, ...run(1415139959, 1415139961), 1415145399, ...run(1415156214, 1415156236)], at: [-822, -258], r: 100 },
  voxhall: { ids: [87686132, 51266014], at: [-567, -8], r: 55 },
  kunsthal: { ids: [107356030, 540489860], at: [-341, -106], r: 32 },
  turbinehallen: { ids: [1137512706, 1137512708, 1137512709, 1137512710], at: [325, -575], r: 85 },
  jaegergaarden: { ids: [17356097], at: [-10, -798], r: 52 },
  samso: { ids: [...run(360649300, 360649309), 90114036], at: [-326, 684], r: 50 },
  museer: { ids: [41313296, 231422702, 231422703, 1009135749, ...run(1009135751, 1009135756)], at: [-285, 1160], r: 150 },
  klostervangen: { ids: [83169931, 83169935, 231353897, 231353899, 231353900, 231353903, 231353907, 231353908, 231353912, 231353915, 23135389802], at: [-603, 728], r: 115 },
  markus: { ids: [1477093], at: [-607, 533], r: 32 },
  katedral: { ids: [635792096, 635792095, 635792093, 112587644, 112587652], at: [288, 118], r: 62 },
  dgi: { ids: [231542412, 231542416, 231542417, 231542419], at: [-80, -793], r: 52 },
  statsbib: { ids: run(1009135726, 1009135730), at: [-507, 1590], r: 60 },
  prispark: { ids: [1010369843], at: [-960, 172], r: 45 }, // the car park behind Prismet (prispark-plan.js)
  johannes: { ids: run(1416507083, 1416507104), at: [167, 1461], r: 40 },
};
const ring = (x, y, r) => [Array.from({ length: 8 }, (_, i) => [x + r * Math.cos(i * Math.PI / 4), y + r * Math.sin(i * Math.PI / 4)])];
export const TALL = [[486.6, 693.1, 3, 31], [360.9, -37, 4.5, 21], [243.5, -467.4, 6, 28.3], [-135.2, 235.5, 1.8, 32], [-619.4, 510.5, 4.6, 28], [-783.2, -209.3, 2, 22], [-10.4, -798, 26, 17.4], [298, -585, 8, 15.4]].map(([x, y, r, H]) => ({ r: ring(x, y, r), H, y: 0, roof: { flat: 1 } })); // the towers of Mejlborg, Toldboden and the baths, the spire of Vor Frue Kirke, the tower of Sankt Markus Kirke, the turret of Godsbanen, Jægergården and the brick house by Turbinehallen
