// Flat roofs on Aarhus Ø as the aerial photo shows them, by OpenStreetMap id. First sorted by colour (scripts/roof-kinds.js), then checked by eye:
// dark felt looks like solar panels to a colour test. Everything not listed keeps plain felt.
// Houses cut into pieces in scripts/sunk.mjs have their kinds there.
const SETS = {
  planted: [329409873, 540068314, 540068316, 330272313, 231342380, 446730041],
  solar: [696936160, 172574244, 1217042940, 1217042941, 1217042943, 1217042945, 1217042946, 230539247, 1220511172, 1220511186, 1220511188],
  terrace: [107363057 /* Salling: rooftop.js */, 540068320, 1217533603, ...Array.from({ length: 24 }, (_, i) => 1220511173 + i).filter(id => id !== 1220511186 && id !== 1220511188)], // furnished in terraces.js
  green: [213210069], // pale green felt
};
export const ROOFKIND = new Map(Object.entries(SETS).flatMap(([k, l]) => l.map(id => [id, k])));
