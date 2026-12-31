// Nicolinehus: what the map lacks and both build-data and the game need. The outlines of the storeys are OpenStreetMap's; these are corrections after the user's pictures.
// The northern block stands on columns towards Strædet, and its yard lies one storey higher than the map says; the low wing has a front of two storeys with terraces on top; the brick hut beside the containers has one storey.
export const COLOUR = '#a3695a'; // of the plain houses that stand in for it from afar
export const FULL = 1220511187, HUT = 1118939474, G = 4.3, STOREY = 3.15; // height of the ground floor and of those above
export const GROUND = [[944.8, 993.9], [909.2, 959.6], [918.4, 950.1], [921.3, 953], [925, 956.5], [926.4, 955.05], [980.56, 954.18], [981.8, 955.4], [991, 945.8], [999.8, 954.2], [953.5, 1002.3]]; // of the northern block, set back below the arcade
export const YARD = [[925, 956.5], [929.5, 951.8], [977.2, 951], [981.8, 955.4], [954, 984.4]], FRONT = [[865.55, 914.4], [901.93, 877.91], [905.45, 880.94], [868.8, 917.73]];
export const PARTS = [{ id: 122051118701, r: YARD, y: G, H: 13.75, n: 3 }, { id: 122051118702, r: FRONT, y: 0, H: 7.45, n: 2 }];
export const COLUMNS = Array.from({ length: 10 }, (_, i) => { const t = i / 9; return [930.3 + 46 * t, 952.42 - .8 * t]; }); // the middles of the brick columns along Strædet
// the containers across Johanne Bergs Gade: s metres along that street, n away from it. Placed by fitting the user's picture from the air to the map
export const site = (s, n) => [844.3 + .7 * s - .714 * n, 907.3 - .714 * s - .7 * n];
