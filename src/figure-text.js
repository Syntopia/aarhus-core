// The figures of src/figures.json as they are written: on the start screen (vite.config.js) and at the end of the Tour (ending.js)
const about = (n, to) => (Math.floor(n / to) * to).toLocaleString('en-GB');
export const say = f => ({ houses: about(f.houses, 100), km2: f.km2, landmarks: f.landmarks, rooms: f.rooms, cars: about(f.cars, 1000), people: about(f.people, 1000), mb: Math.round(f.bytes / 1e6 + 3) }); // the code is about 3 MB more than what lies in public/
