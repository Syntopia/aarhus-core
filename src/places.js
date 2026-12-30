// The special places: markers on the map (map.js, key P). The first nine also have a number key.
// [name, x, y, x and y of what one looks at, its height, street to stand on with the car]
// where the game begins, in the car: Banegårdspladsen, looking down Park Allé to the town hall. h: heading, 0 = east
export const START = { x: -260.86, y: -617.55, h: 1.592 };
const AREAS = {
  'Quick keys': [
    ['Åboulevarden', -215, 0, -120, 30, 16, 'Åboulevarden'], ['Store Torv and the cathedral', 98, 138, 203, 98, 60], ['ARoS', -430, -260, -482, -238, 45], ['Havnegade', 330, -170, 400, -240, 20], ['Rådhuset', -235, -330, -281, -383, 60],
    ['Isbjerget', 1345, 1071, 1400, 1012, 45, 'Mariane Thomsens Gade'], ['Lighthouse', 1408, 1085, 1514, 1068, 142, 'Helga Pedersens Gade'], ['AARhus', 1246, 878, 1292, 775, 64, 'Irma Pedersens Gade'], ['Salling Tårnet', 962, 880, 996, 902, 14, 'Bernhardt Jensens Boulevard'],
  ],
  'Aarhus Ø': [
    ['The marina', 873, 994, 850, 1030, 12], ['Badehusene', 1262, 738, 1308, 706, 12], ['Havnebadet', 1112, 878, 1085, 850, 10], ['Irmahus and Kampanilen', 1176, 938, 1212, 886, 64], ['Nicolinehus', 1006, 945, 955, 940, 50, 'Bernhardt Jensens Boulevard'], ['Grundfos Kollegiet', 990, 976, 1030, 999, 44], ['The canal by Thit Jensens Gade', 1252, 944, 1310, 900, 30],
    ['Z-huset and the end of the boulevard', 1250, 1163, 1215, 1206, 36, 'Bernhardt Jensens Boulevard'], ['Bugtpromenaden and the bay', 1395, 1212, 1520, 1240, 10], ['The point below Lighthouse', 1536, 1046, 1514, 1068, 142],
  ],
  'Old town': [
    ['Aarhus Teater from inside', 202.1, 21, 230, -30, 24], ['The crypt church from inside', -138.3, 220.2, -138, 236, 12], ['Aarhus Teater', 186, 52, 230, -30, 24], ['The cathedral from inside', 141, 114.2, 190, 101.7, 20], ['ARoS from inside', -470.5, -270.5, -482, -256, 20], ['The rainbow panorama', -474, -262, -489.5, -235.2, 45], ['The Dome from inside', -388.5, -341, -417.5, -328.7, 12], ['Sankt Clemens Torv and Bro', 70, 14, 0, -70, 14], ['Magasin and Immervad', -28, 116, -75, 62, 20], ['Vor Frue Kirke', -118, 262, -157, 237, 30], ['Vor Frue Kirke, the Catholic church', -136, -505, -177, -500, 50], ['Latin Quarter: Volden', 45, 185, 75, 250, 14], ['Latin Quarter: Graven', 120, 322, 218, 278, 14], ['Møllestien', -322, 78, -390, 60, 8], ['Vesterbro Torv', -491, 250, -420, 215, 16], ['Mejlgade', 256, 105, 270, 190, 14],
  ],
  'Øgaderne and the university': [
    ['The Aula and the grass theatre', -372, 1572, -393, 1612, 62], ['University park and lakes', -205, 1225, -230, 1420, 45], ['Bogtårnet', -560, 1655, -519, 1613, 90, 'Nordre Ringgade'], ['The lower lakes', -150, 1015, -70, 1080, 30], ['Sjællandsgade', -390, 560, -470, 700, 28, 'Sjællandsgade'],
    ['Samsøgade', -250, 640, -400, 800, 34, 'Samsøgade'], ['Ny Munkegade', -230, 520, -270, 760, 30, 'Ny Munkegade'], ['Nørrebrogade and Letbanen', 120, 930, 20, 1200, 40, 'Nørrebrogade'], ['Høegh-Guldbergs Gade', -226, 946, -330, 1010, 45, 'Høegh-Guldbergs Gade'],
  ],
  'Trøjborg and the shore': [
    ['Trøjborg: Tordenskjoldsgade', 505, 1491, 640, 1452, 30, 'Tordenskjoldsgade'], ['Nordre Kirkegård', 448, 1290, 478, 1297, 12], ['Skovvejen', 695, 1365, 730, 1480, 34, 'Skovvejen'], ['Riis Skov', 800, 1590, 860, 1660, 24], ['The beach by Riis Skov', 985, 1552, 1040, 1660, 4], ['The marina: Træskibshavnen', 925, 1470, 1000, 1420, 10], ['Sankt Johannes Kirke', 118, 1435, 157, 1463, 30, 'Peter Sabroes Gade'], ['Østbanetorvet', 545, 760, 575, 850, 14, 'Kystvejen'],
  ],
  'Den Gamle By and the botanical garden': [
    ['Møntmestergården from inside', -928.3, 368.8, -915, 375, 9], ['The tropical house', -901.1, 428.1, -880, 442, 20], ['Den Gamle By: the square', -937, 362, -915, 385, 9], ['Den Gamle By: the 1970s', -926, 262, -902, 236, 14], ['Den Gamle By: the canal', -978, 330, -935, 310, 10], ['The greenhouses', -918, 478, -880, 442, 20], ['Prismet', -985, 132, -920, 175, 45, 'Silkeborgvej'], ['The post mill', -884, 362, -864, 384, 12], ['The rose garden', -842, 478, -780, 450, 6],
  ],
  'The railway station and the harbour in the south': [
    ['Aarhus H: the front', -190, -588, -179, -624, 24], ['Aarhus H: under the train hall', -224, -683.6, -204, -678, -2], ['Bruuns Bro and the tracks', -269, -712, -258, -706, 14, 'M.P. Bruuns Gade'], ['Bruuns Galleri and EY-Huset', -44, -684, -90, -700, 50, 'Værkmestergade'], ['Godsbanen', -800, -590, -760, -620, 20], ['The harbour crane', 800, -30, 827, 19, 50], ['De Fem Søstre', 520, -562, 612, -515, 22, 'Sydhavnsgade'], ['Aarhus City Tower', 92, -668, 106, -638, 34, 'Værkmestergade'], ['Mindet', 548, -512, 484, -552, 60], ['TRÆ', 262, -872, 232, -826, 34], ['Kulbroen', 267.2, -808.7, 230, -798, 8],
  ],
  'Gellerupparken and the outer town': [
    ['Gellerupparken', -4560, 180, -4630, 260, 30, 'Karen Blixens Boulevard'], ['Gellerup Kirke', -4520, 5, -4564, -25, 30], ['Gellerup Bibliotek and Gellerupbadet', -4480, 420, -4411, 376, 20], ['City Vest', -4590, -178, -4528, -165, 16], ['Bazar Vest', -4500, 800, -4560, 860, 16],
    ['Hasle Torv', -2770, 1270, -2789, 1233, 24], ['Storcenter Nord', -1157, 1456, -1159, 1492, 9], ['INCUBA Next', -1228, 1764, -1268, 1797, 25, 'Helsingforsgade'], ['Tivoli Friheden', -560, -2050, -620, -2160, 24], ['Atletion', -850, -2480, -899, -2593, 30], ['Viby Torv', -2730, -2950, -2786, -3000, 30],
  ],
  'The coast, the woods and the lake': [
    ['Marselisborg Slot', -316, -3092, -287, -3136, 16], ['Mindeparken', 78, -2946, 63, -2917, 10], ['Marselisborg marina', 610, -1870, 520, -1950, 14, 'Marselisborg Havnevej'], ['Varna Palæet', 500, -3452, 538, -3476, 18], ['The Infinite Bridge', 652, -3440, 695, -3471, 6], ['The deer park', 575, -3936, 594, -3930, 5],
    ['Den Permanente', 1488, 2262, 1500, 2320, 5], ['Bindesbøll Byen', 1448, 3338, 1540, 3319, 24, 'Bindesbølls Allé'], ['The university hospital', -2202, 3600, -2245, 3680, 40], ['Brabrand Sø: the bird tower', -4300, -1332, -4315, -1356, 12], ['Aarhus Rostadion', -6112, -676, -6124, -648, 8],
    ['Sankt Pauls Kirke', -236, -1050, -224, -1088, 28, 'M.P. Bruuns Gade'], ['Ingerslevs Boulevard and Sankt Lukas', -760, -1258, -836, -1240, 40, 'Ingerslevs Boulevard'], ['Ceres Corner and Bryggerhaven', -1120, -10, -1160, 20, 30], ['The water tower', -1370, -1020, -1400, -1000, 34], ['The water tower on Randersvej', -668, 3008, -693, 3046, 24, 'Randersvej'], ['Archouse (Unity)', -708, 3060, -775, 3078, 60, 'Randersvej'],
  ],
  'Shops and stations': [
    ['Rådhuset from inside', -263.3, -365.4, -270, -390, 30], ['Musikhuset from inside', -486.7, -374.9, -554, -328, 20], ['Salling Rooftop', -35, -148.4, -11, -161, 24], ['Søndergade', -55, -150, -115, -282, 18], ['Telefontorvet and Busgaden', -62, -64, -90, -95, 14], ['Banegårdspladsen', -272, -560, -250, -450, 20], ['Musikhuset', -492, -400, -554, -328, 20], ['Ridehuset and Vester Allé', -395, -300, -354, -330, 12],
  ],
  'Harbour front': [
    ['Dokk1 from inside', 417.2, -226.4, 425, -268, 25], ['Dokk1', 505, -200, 425, -268, 25], ['Europaplads', 293, -298, 303, -218, 37], ['Toldboden and Skolebakken', 318, 20, 331, -58, 16], ['Navitas', 423, 330, 494, 285, 28], ['Politigården', 238, -388, 214, -364, 9, 'Dynkarken'], ['Mejlborg', 497, 742, 488, 690, 20, 'Kystvejen'], ['Nørreport and Letbanen', 435, 485, 500, 640, 20, 'Kystvejen'], ['The green point by Navitas', 610, 345, 690, 290, 8], ['Domen', 676, 186, 688, 223, 5], ['Shipping Huset', 726, 656, 759, 772, 22, 'Bernhardt Jensens Boulevard'],
  ],
};
// how a place looks on the map: its icon (ICONS in map.js), 1 to 3 = how soon its name shows when one zooms in, and solid: the building it is about gets the landmarks' colour (more than 1: every house within so many metres)
const LOOK = {
  'Rådhuset from inside': ['tower', 2], 'Aarhus Teater from inside': ['theatre', 2], 'The tropical house': ['tree', 2], 'Dokk1 from inside': ['book', 2], 'Musikhuset from inside': ['music', 2], 'The crypt church from inside': ['church', 2], 'Møntmestergården from inside': ['house', 2], 'Salling Rooftop': ['bag', 1],
  'The cathedral from inside': ['church', 2], 'ARoS from inside': ['museum', 2], 'The rainbow panorama': ['museum', 1], 'The Dome from inside': ['dome', 1],
  'Åboulevarden': ['street', 2], 'Store Torv and the cathedral': ['church', 1], ARoS: ['museum', 1], Havnegade: ['anchor', 3], 'Rådhuset': ['tower', 1], Isbjerget: ['tower', 1, 62], Lighthouse: ['tower', 1], AARhus: ['tower', 2], 'Salling Tårnet': ['tower', 2],
  Gellerupparken: ['tower', 1], 'Gellerup Kirke': ['church', 2], 'Gellerup Bibliotek and Gellerupbadet': ['book', 2], 'Bazar Vest': ['bag', 2], 'City Vest': ['bag', 2], 'Hasle Torv': ['street', 2], 'Storcenter Nord': ['bag', 1], 'INCUBA Next': ['tower', 2], 'Tivoli Friheden': ['wave', 1], Atletion: ['tower', 2], 'Viby Torv': ['street', 1],
  'Marselisborg Slot': ['house', 1], Mindeparken: ['tree', 2], 'Marselisborg marina': ['boat', 1], 'Varna Palæet': ['house', 3], 'The Infinite Bridge': ['wave', 1], 'The deer park': ['tree', 1], 'Den Permanente': ['wave', 2], 'Bindesbøll Byen': ['house', 2], 'The university hospital': ['tower', 1],
  'Brabrand Sø: the bird tower': ['tree', 2], 'Aarhus Rostadion': ['boat', 2], 'Ingerslevs Boulevard and Sankt Lukas': ['church', 2], 'Sankt Pauls Kirke': ['church', 2, 1], 'Ceres Corner and Bryggerhaven': ['tower', 3], 'The water tower': ['tower', 2], 'The water tower on Randersvej': ['tower', 1, 1], 'Archouse (Unity)': ['tower', 2, 40],
  'The marina': ['boat', 1], Badehusene: ['wave', 2], Havnebadet: ['wave', 1], 'Irmahus and Kampanilen': ['tower', 3], Nicolinehus: ['tower', 3], 'Grundfos Kollegiet': ['tower', 3, 1], 'The canal by Thit Jensens Gade': ['wave', 3], 'Z-huset and the end of the boulevard': ['tower', 3], 'Bugtpromenaden and the bay': ['wave', 2], 'The point below Lighthouse': ['wave', 3],
  'Aarhus Teater': ['theatre', 1], 'Sankt Clemens Torv and Bro': ['street', 3], 'Magasin and Immervad': ['bag', 2], 'Vor Frue Kirke': ['church', 2], 'Vor Frue Kirke, the Catholic church': ['church', 3], 'Latin Quarter: Volden': ['street', 2], 'Latin Quarter: Graven': ['street', 3], 'Møllestien': ['house', 1], 'Vesterbro Torv': ['street', 2], Mejlgade: ['street', 2],
  'The Aula and the grass theatre': ['book', 2], 'University park and lakes': ['tree', 1], 'Bogtårnet': ['book', 2], 'The lower lakes': ['tree', 3], 'Sjællandsgade': ['street', 3], 'Samsøgade': ['street', 3], 'Ny Munkegade': ['street', 3], 'Nørrebrogade and Letbanen': ['train', 3], 'Høegh-Guldbergs Gade': ['street', 3],
  'Trøjborg: Tordenskjoldsgade': ['street', 2], 'Nordre Kirkegård': ['tree', 1], Skovvejen: ['street', 3], 'Riis Skov': ['tree', 1], 'The beach by Riis Skov': ['wave', 2], 'The marina: Træskibshavnen': ['boat', 3], 'Østbanetorvet': ['train', 2], 'Sankt Johannes Kirke': ['church', 2, 1],
  'Den Gamle By: the square': ['house', 1], 'Den Gamle By: the 1970s': ['house', 3], 'Den Gamle By: the canal': ['house', 3], 'The greenhouses': ['dome', 1], 'The post mill': ['mill', 2, 1], 'The rose garden': ['tree', 3],
  'Aarhus H: the front': ['train', 1, 30], 'Aarhus H: under the train hall': ['train', 3, 1], 'Bruuns Bro and the tracks': ['train', 3], 'Bruuns Galleri and EY-Huset': ['bag', 2], Godsbanen: ['theatre', 1], Prismet: ['tower', 1, 45], 'The harbour crane': ['anchor', 1], 'De Fem Søstre': ['tower', 1, 1], 'Aarhus City Tower': ['tower', 2, 1], Mindet: ['tower', 1, 1], 'TRÆ': ['tower', 1, 1], Kulbroen: ['street', 1],
  'Søndergade': ['bag', 1], 'Telefontorvet and Busgaden': ['street', 3], 'Banegårdspladsen': ['street', 3], Musikhuset: ['music', 1], 'Ridehuset and Vester Allé': ['theatre', 2], Dokk1: ['book', 1], Europaplads: ['street', 2, 1], Politigården: ['tower', 2, 1], Mejlborg: ['tower', 2, 1], 'Toldboden and Skolebakken': ['anchor', 2, 1], Navitas: ['tower', 1], 'Nørreport and Letbanen': ['train', 2], 'The green point by Navitas': ['tree', 3], Domen: ['dome', 2], 'Shipping Huset': ['tower', 3],
};
// places that are a room, a roof or a ring: the house and the spot in it (inside.js). On the large map they have a side of their own; those in OPEN are out of doors too and stand on both
const INSIDE = { 'The cathedral from inside': ['cathedral'], 'ARoS from inside': ['aros'], 'The rainbow panorama': ['aros', 'ring'], 'The Dome from inside': ['aros', 'dome'],
  'Rådhuset from inside': ['raadhus'], 'Aarhus Teater from inside': ['teater'], 'The tropical house': ['tropic'], 'Dokk1 from inside': ['dokk'], 'Musikhuset from inside': ['foyer'], 'The crypt church from inside': ['krypt'], 'Møntmestergården from inside': ['stue'], 'Salling Rooftop': ['salling'], Kulbroen: ['kulbro', 'middle'] };
const OPEN = ['The rainbow panorama', 'Salling Rooftop', 'Kulbroen'];
export const PLACES = Object.values(AREAS).flat().map(([name, x, y, tx, ty, H, street]) => ({ name, x, y, tx, ty, H, street, h: Math.atan2(ty - y, tx - x), inside: INSIDE[name], open: !INSIDE[name] || OPEN.includes(name), short: name.replace(' from inside', ''), icon: LOOK[name]?.[0] || 'street', rank: LOOK[name]?.[1] || 3, solid: LOOK[name]?.[2] || 0 }));
