// Where things are on a bicycle, shared by the bike (bicycle.js) and whoever rides it (people.js, in a worker). Metres, forward +x, right +z
const rear = -.56, front = .56, hub = .35, wheel = .35, crank = [-.1, .275], seat = [-.33, .955], head = [.27, .87], grip = [.105, 1.085, .285], axis = [-.327, .945];
export const BIKE = { rear, front, hub, wheel, crank, seat, head, grip, throw: .165,
  grips: z => [[grip[0] + .048, grip[1] + .006, z * (grip[2] - .04)], [grip[0] - .052, grip[1] - .006, z * (grip[2] + .043)]], // front and rear end of a grip
  STEERED: `vec3 steered(vec3 p, float a, float at) { const vec3 u = vec3(${axis}, 0.); vec3 h = vec3(${head}, 0.) * at; p -= h; float c = cos(a); return h + p * c + cross(u, p) * sin(a) + u * dot(u, p) * (1. - c); }` };
