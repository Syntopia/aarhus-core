# Notes for whoever works on this next

A browser driving game in the real Aarhus: old town, Aarhus Ø, Øgaderne, Trøjborg, the university park, Den Gamle By, the botanical garden, and the railway station with Godsbanen and the harbour in the south. three.js and vite, plain ES modules.
[README.md](README.md) is the short introduction, with licences; [docs/FILES.md](docs/FILES.md) says what each file does. This file holds what is not obvious from the code: how the map is made, how to use the aerial photos, and what has been decided.

## Decisions to keep

- Model from what the photos show. Never use an aerial photo, a supplied photo or a Street View picture as a texture, and never ship one.
- Textures and details are procedural. Do not copy assets from the reference game (mistral-13.vercel.app).
- The game starts at Banegårdspladsen, looking down Park Allé to the town hall (`START` in `src/places.js`), by day with a clear sky and wet roads (`wx` in main.js). The user chose both on 25 December 2026; before that it was Åboulevarden under cloud.
- Graffiti only at Godsbanen, Institut for (X), the railway cutting and Ringgadebroen, as requested. Keep dolly zoom at 0.
- Number plates look Danish. One-way streets carry "Ensrettet" signs.
- Streets that pass over each other must not meet at grade. Sankt Clemens Bro lies above Åboulevarden: see `src/levels.js`.
- Do not model from Google Street View; its terms do not allow it.
- Never print, log, commit or ship the keys in `.env.local`. Only use it when the user has said so.

## Coordinates

- Local metres, x east and y north, from lat 56.1560, lon 10.2075. One degree of latitude = 111320 m; longitude the same times cos(56.156°).
- In three.js: x = x, height = y, and north = **−z**.
- Aerial photos and municipal data use EPSG:25832. `utm(x, y)` in `scripts/compare.js` converts local metres to it. Grid north there is turned a little against ours, so do not just add an offset.
- Headings: 0 = east, a quarter turn = north. The kerb is 0.12 m high; the water lies at −2.05 m.

## How the map is made

```
npm run fetch      OpenStreetMap: data/osm.json, osm-oe.json, osm-uni.json, osm-west.json, osm-south.json and the addresses, osm-addr.json and osm-addr-south.json, and the bus lines, osm-bus.json (a name as argument fetches only that one)
npm run heights    building heights from the municipal 3D model of 2006
npm run terrain    the lie of the land in the outer town
npm run data       scripts/build-data.mjs, about 20 seconds, then npm run outer (which also counts the figures on the start screen)
```

`npm run data` writes `data/city.json` (readable, for looking things up) and what the game loads: `public/data/core.bin` (roads, lines, junctions, hills) and `public/data/tiles/x_y.bin`, one for each 512 m with its houses, ground, props and four pieces of 256 m of the grids. `scripts/tiles.mjs` cuts the town up and checks that the tiles joined give the same town. `src/tiles.js` opens them.
Data and code must match. After a change to what build-data writes, rebuild and then reload the page. "… is not iterable" at start nearly always means old data. The dev server reloads as soon as code is saved, so that message can also appear for a moment during a rebuild.
`data/` is not in version control (see [data/README.md](data/README.md)), but `public/` is: commit it after a rebuild, since GitHub only runs `vite build`.

The game is published by `.github/workflows/pages.yml` at every push to `main`, under `/aarhus-core/`. Never write a path like `/data/…` straight into a `fetch`: use `asset()` in `src/unpack.js`, or it works here and fails there. `npm run build` and `npm run preview` show it in that folder.
`sammenligning/` holds the aerial photo and must never be committed.

Surfaces are cut from each other in order: each `take()` in build-data gets what earlier ones left. A new surface needs four things: a `take`, an entry in `ground`, one in `KIND` (what the car and people may do there) and one in `FLOOR` in `src/ground.js`.

### Extending the map

1. Add an Overpass box to `scripts/fetch-osm.sh` and merge the file in build-data.
2. Widen the outline (`NORTH`) and the frame. Outside it stand plain blocks (`city.back`), then open land.
3. Check the light map in `src/light.js`: it covers the frame, so a larger map means coarser light or more memory.
4. Fetch aerial tiles for the new part (below) and compare.
5. Measure the frame time in the **old** part too. Draw things in tiles and give props a view distance (`src/props.js`).

These steps are for the inner town. The rest of the map is made by rule, tile by tile: see the next section.

### The outer town (out past Ringvejen, west to Gellerupparken)

Built 27 December 2026. The town of before is the **inner** one, read whole at the start as ever. Round it lie 214 files of 512 m ("wards") on the same lattice, 29.7 MB in all (extended the same day to the southern woods and shore, Brabrand Sø with the rowing stadium at its western end, Risskov and Skejby), of which only those near the player are fetched.

- `npm run outer` (after `npm run data`, which runs it too): 37 s for everything, a few seconds when nothing changed. It builds a tile again only if its map data, terrain, code, neighbours or its lines in `src/marks/plan.js` changed; stamps are in `data/wards`. `node scripts/outer.mjs 3,-2` makes one tile, `--all` every one. **It writes the grids of 23 of the inner tiles as well**, so `build-data.mjs` alone leaves holes along the join.
- Files: `public/data/wards/x_y.bin` (one tile), `far.bin` (plain houses, main streets, woods and water of all: the view from afar and the map; 0.7 MB after the start), `outer.bin` (outline, terrain, sea, shop names, raised streets; 0.13 MB at the start). `scripts/ward.mjs` makes a tile, with rules for villas, terraced houses, flats, estates, halls and offices (`SUBURB` in `src/buildings.js`).
- To extend: another rectangle in `OUT` in `scripts/outer.mjs`, its boxes in `scripts/fetch-osm.sh`, and `DEM` in `scripts/fetch-terrain.mjs` if it reaches further. Nothing is added to the start but terrain.
- In the game `src/wards.js` keeps two rings round whoever is followed: `near` (all of a tile) and `sight` (far view), both in `SPAN` in main.js. A tile comes in parts (`PARTS`), each joining in a picture of its own. **Whatever must know of a tile needs an add and a remove**: grids, maps, walls for flying, houses, plain houses, street things, streets, parked cars, lights, loose things. Fly away and back and compare counts (`world.block.length`, `homes.all.length`): they must be the same.
- The inner town ends half way through its last tiles in the north and east. Their files hold the grids of the whole tile, and `cells` in `src/tiles.js` must read two blocks to a tile. Until 30 December 2026 it left out the last row and column, so an invisible wall 256 m deep lay across Randersvej and every other street at y 1939. `npm test` checks that no street is a wall.
- `city` holds only the inner town. For streets out there use `abroad` in main.js or `outer.street`, which also knows tiles that are not loaded.
- Anything that moves the player far goes through `travel` in main.js: it waits for the tiles and shows a short line. A tile that is missing counts as a wall.
- A house belongs to the inner town by **place** (`seen` in `scripts/outer.mjs`), not only by its number: the inner builder cuts some into parts and steps with numbers of their own. Without that, 222 stood in both, some with their walls flickering through each other. `npm test` checks.
- Houses there are numbered from 10000, 1000 for each tile. A tile with more than 1000 houses would break that; `npm test` checks.
- Terrain: Mapterhorn's 10 m heights, blended over 300 m into the inner town, which is flatter than the real one. Where the 2006 model reaches (x > −4300, y < 2300) it gives house heights and roofs; further out they come from storeys in the map or by rule. So **all heights in Gellerup are tagged or guessed**, none measured.
- Heights that stand only on a house's parts in the map (`building:part`) count since 31 December 2026: `ward.mjs` lets the parts replace their outline when they cover 70 % of it, and otherwise puts what is higher on top, as the inner town does. Before that some 1,770 parts were skipped, so Systematic's tower was 2.75 m. Its 58 m are the builder's figure (`TAGS` in `src/marks/plan.js`); the map says 13 storeys. A part without a roof shape takes the outline's. `npm test` checks three such houses.
- Streets above others: `scripts/raise.mjs` finds crossings without a joint, lifts the upper street 5.3 m (3.3 over a path, or to its real level), and lets everything joined to it fall 1 in 20. The ground below is straightened, since the height data still held traces of the bridges. `src/over.js` is the table, read by `src/levels.js`; there `lift(x, y)` without a level is the **ground**, unlike at the station. The camera of a car below such a street must use the lower level too (`pose` in main.js). Where a raised street is less than `LOW` above the ground, nothing passes below. The look (`src/overpass.js`) and all ramps are by rule.
- The suburbs are quieter: `THIN` in `src/life.js`, metres of street for each car, bike and walker.
- By rule or guessed: colours, windows, most roofs, hedges, bushes, street lamps where the map has none, parked cars, woods. Only the landmarks below are modelled by hand, and **nothing has been compared with aerial photos**: none have been fetched for it.
- Not there yet: house numbers, bus lines, trams and trains (only rails), traffic lights on raised streets, sounds of their own.
- On 27 December 2026, 1400 × 800, before and after: the station 22.7 and 22.6 ms per picture, Sankt Clemens Bro 20.3 and 19.9; out there 17 to 23. Phone settings, both versions in turn: 16.8 to 22.0 before, 17.1 to 18.8 after; out there 13 to 17. A jump to Gellerup takes 1.1 to 1.3 s on a fast line. Flying to four corners and back left nothing behind.

### Landmarks of the outer town (`src/marks/`)

Built 27 December 2026 after the user's pictures in `data/references/` (reference only; that folder is never committed or shipped).

- `src/marks.js` fetches a landmark's module when somebody comes within its `far`, builds it a step per picture (`yield`), and drops it again. One module each in `src/marks/`: `export default function* (w, extra)`. `kit.js` has the tools (`tools(w, z)`), `deer.js` and `shore.js` are shared by some.
- `src/marks/plan.js` is the table, read by the game **and** by `scripts/ward.mjs` and `build-data.mjs`: place, reach, and `own`, the OpenStreetMap houses it draws itself. Such a house is not drawn by the tile but still blocks. `ROWS` are terraced rows, `BARE` places without scattered trees and cars, `SPLIT` cuts a house in two so that a street passes (block B4 in Gellerup), `TAGS` gives houses a colour and storeys, `HARD` is shore that is a quay though grass lies behind. After a change there run `npm run outer`. An `own` house without a module that draws it is invisible.
- Things that move go through `t.mover` or `extra.moving` (which gets the player as third argument); lamps through `extra.lamps`. Reeds, brooks, fences and lookout towers are tools too.
- Storcenter Nord (`nord.js`) and INCUBA Next (`incuba.js`) are after photos, drawings and pieces of the aerial photo from the user; the two Google Earth pictures sent with them were not used. INCUBA's tower has 12, 16, 18 and 20 storeys, as the map and the architects' drawings say; seen from the street, a setback hides half a row, which was once miscounted as fewer. `PAVED` in `plan.js` are squares with slabs that the map leaves out or calls grass. Left out: the steps up to Storcenter Nord's entrance; the round place by INCUBA is sunk in reality and lies on the ground here.
- The water tower on Randersvej and Archouse, once Unity Aarhus (`randersvej.js`, 28 December 2026), are after five pictures from the user. Archouse steps down from 28 to 7 storeys: `SPLIT` has its pieces and `STEPS` their storeys, which the tiles and the far view follow too. The school beside them is yellow by `TAGS`.
- A football match is played on Aarhus Stadion (28 December 2026). `src/football.js` is the game as plain numbers (runs in node, `npm test`), `src/match.js` draws it: players moved by the shader, ball, nets, score, and people on the seats who rise at a goal. Only while somebody can see into the bowl. It is AGF against Brøndby and begins at 2 to 0, as the user asked; the kits are those the user named for the match of 22 March 2026: AGF white, dark blue, dark blue; Brøndby blue with a yellow pattern, blue, yellow. How the pattern runs is by rule. No club badges or advertisements; there is no sound of it. The pitch lies several metres above the ground of the map, so mind a camera's height there. What moves at a landmark goes to `taa.js` through `extra.folk`.
- City Vest (`cityvest.js`, 28 December 2026) is after four photos from the user: light concrete, a frame tower, the coloured wall with its name. The ground falls 9 m along it. The eastern and northern fronts are by rule.
- The far view's land is squares of 32 m, which cut across hollows: until 30 December 2026 it buried Strandvejen by 1.2 m and touched some twenty other streets. `sink` in `src/far.js` lowers each corner until the squares round it lie below the real ground; `npm test` checks.
- The far view and the map leave out only houses with `gone: 1`, so that landmarks drawn by a module show there too.
- **The outer town's tiles lay no rails inside the inner town** (`ctx.town` in `ward.mjs`): `src/railway.js` does, down in the cutting. Until 28 December 2026 both did, and tracks lay across Bruuns Bro. `npm test` checks.
- Skejby hospital (`auh.js`): the white ward blocks are two long stepped outlines (`OVER`) on top of the brick wings, from the aerial photo. Its two bridges to the Forum stand on one pier each in the tiles (`SPLIT`), so one can pass below.
- The rowing stadium (`rowing.js`), Gellerup Kirke (`kirke.js`) and Gellerupbadet (`badet.js`), 27 December 2026, are after 18 pictures from the user, listed in `data/references/NEW.md`. The pool inside the bath is not modelled.
- The memorial court in Mindeparken (`mindeparken.js`, mended 31 December 2026): `bank` there is the height of the grass round it, and the hedges follow it (`foot` in `t.hedges` may be worked out for each place). A `k.rect` wall is seen from one side only: give it a back where one can come round it. The side ways' 25 steps lie flat.
- Heights in a module are above the ground at one point (`z`); on a slope take the highest corner.
- Each file's first line says what is measured, judged and by rule. Mostly judged: heights, windows, colours. Guessed: where the deer stand. Left out: the murals on Bazar Vest, the guard at the palace, Gellerup's footbridge with arches (not in the map).
- Shore: `shore()` in `ward.mjs` says for each corner whether sand or grass runs out (1) or it is open below a jetty (2); otherwise it is a quay. Water runs on below jetties (`layWater`). No plain land is drawn over the sea (`src/far.js`, `country` in `src/ground.js`).
- To test: fly there, then away and back, and compare counts; on 27 December 2026 they were the same after three journeys. No flicker at ten landmarks. Frame time in the old town against the last commit, in turn, on a busy computer: 36 to 39 ms and 37 to 39 at the station; phone settings 16.0 and 15.1. At six landmarks 13 to 24 ms.
- Run one test browser at a time: several at once made the user's computer unusable.

### Hedges

- `src/hedge.js` is the only hedge: a dark core with leaves of `src/trees.js` laid loosely over it, in pieces of 1.2 m (`laid`, `along`). The user rejected hedges made of plain boxes (27 December 2026): never draw one as a box, and do not thin the leaves close by, or the bare core shows.
- They stand along villa roads by rule (`props.hedge`, `ward.mjs`: whole rows, no single pieces), along the map's hedges in the garden and Den Gamle By (`city.hedges`), round the cemetery (`props.rim`) and at landmarks (`t.hedges`). The knee-high clipped edges of single graves are still boxes.
- Full leaves within about 12 m of a block of 30 m, a quarter as many to 60 m, fewer beyond, none past 300 m. On 27 December 2026, on a busy computer, with and without hedges in turn in three villa streets: 0 to 5 ms of 24 to 30; earlier, with less thinning further off and a calmer computer, 1.5 to 2 of 17 to 19.

### The edge of the map

- `src/edge.js` works out, in `scripts/outer.mjs`, which shares it out over the tiles, what hides the land outside: a strip of grass 15 m wide, two rows of scrub, two of trees, and red and white barriers where a street is cut off (58). It follows the outline of the whole map, so it moves with it. It leaves out the sea, the river, railway lines and houses. Drawn by `src/props.js`; working it out takes about 80 ms in node.
- Beyond the edge lies plain land; there are no houses there any more. Those of the far view have windows drawn by a shader (`windows` in `src/ground.js`), and the land has lawns and tufts (`gardens`), for the view from the air.
- Things outside the map are taken out in build-data (bike stands, crossings, stop lines).
- On 27 December 2026: 0 to 3 ms more per picture right at the edge, nothing in the old town.

### The hills (Øgaderne and the university)

- `scripts/extract-model.mjs` takes the feet of the walls out of the 2006 model (`data/model2006/feet.f32`); `scripts/terrain.mjs` makes a smooth 20 m grid of them, `city.hills`. The model's zero lies 3.6 m below ours. The old town and Aarhus Ø stay at 0, and the hill fades in 44 to 144 m from the old area.
- Estimated, not measured: the valley floor (`VALLEY`). Each lake lies just below the lowest part of its own shore.
- `rise(x, y)` in `src/levels.js` is the hill, `lift` the street including bridges. `workshop.put` and props add it themselves; the kit works in absolute heights, so add it there.
- A house has `g`, the height it stands at. On a steep street a long house is cut into pieces of about 14.5 m that step down (id × 100 + i); what cannot be cut is `stiff`, level with a taller foot.
- Shaders: use `vUp` or `y - wG(p.xz)` for height above the street, never the plain world height.
- Every mesh may be in only one of `hideFar`'s lists (`south`, `hillside`, `lowland`), or it is hidden and shown again at every look.
- Tiles on the hill further than 700 m away are not drawn from street level (`hideFar` in main.js); without it Åboulevarden became 6 ms slower.
- `src/uni.js` holds the Aula, its terrace and arcade, the grass theatre, Bogtårnet, Søauditorierne, ivy, brook and the lakes' shores. `look: 'campus'` gives the other university houses yellow brick and tile.
- Gardens in Øgaderne: open ground inside the blocks becomes grass with trees, by rule.
- Green copper: metal with a clearly green tint gets `copper()` in `src/mesh.js` (the cathedral, the town hall and other copper roofs).

### Den Gamle By and the botanical garden (the west)

- `VEST` in build-data is the outline, `MUSEUM` the part inside the museum's walls. Houses in `MUSEUM` get `look: 'museum'`; the quarter from 1927 and 1974 is ordinary town (`YOUNG`). New houses are sorted last, so the old ones keep their numbers.
- `src/gamleby.js` draws the half-timbered houses in the workers. `HOUSES` is the table: one line per OpenStreetMap id with wall, timber, storeys, jetty, boards, windows, roof. Looks were read by eye from Wikimedia Commons photos, the user's pictures and the aerial photo. A house without a line gets one of `MORE` by rule. The oldest farm houses have roofs of `reed`.
- `src/west.js` holds the greenhouses, Blækhuset, the kiosk, the post mill, the well, old cars, flags, guild signs, hedges and garden walls. It is built in small steps after the game has started (`build` is a generator run through `arrive`). Houses it replaces are listed in `handmade` in build-data (`gone: 2`: not drawn, but still solid for flying).
- `city.hedges`: [kind (0 hedge, 1 wall, 2 fence), height, points]. The 3 m "fences" in the map north of the greenhouses are really a hedge garden.
- `src/moentmester.js` is Møntmestergården by hand (`mint`, called in `src/west.js`), after two photos from the user: 19 bays, red windows, oriel with a lead dome, two dormers. Its two outlines are `gone: 2` (`byHand` in build-data). `MINT` is its door, which the room `stue` uses. Storey heights, back, gables and which bay has the door are judged.
- `ground` kinds there: `bed`, `gravel`, `walk` (asphalt path), `pebble` (the museum's cobbles). No lamps, signs or bikes of today inside the museum; lanterns on the walls instead.
- Measured: outlines, ground, the greenhouses' plan. Judged from photos: the greenhouses' heights, colours, timber patterns. By rule or guessed: barrels, which wall a sign hangs on, the well's shape, where the cars stand, most planting.
- Tiles west of x −640 are hidden beyond 430 m from street level, the hand-made things beyond 620 m.
- `crowns.json` has `west` (trees) and `westshrubs` beside the older list.

### Trøjborg, the cemetery and the shore (the north-east)

- `TROEJBORG` in build-data fills what was left of the frame: southern Trøjborg, Nordre Kirkegård, Østbanetorvet, the edge of Riis Skov, the rest of the marina, the quays by Navitas. No new OpenStreetMap box was needed and the grids did not grow. Its houses are sorted last.
- Heights are from the 2006 model as elsewhere. Beyond the last houses the slope ran out over the water, so `terrain.mjs` works it out again with the sea at zero and uses that only north-east of (640, 1260).
- By rule: the trees in Riis Skov (one per 7.5 m) and on the cemetery, gardens and sheds, boats. Jetties are from OpenStreetMap (`MORE` and `SPINES` in `src/boats.js`), so they are taken out of the ground in build-data (`JETTY`, "Bro 2" and so on).
- The graves: `props.graves`, `props.rim` (the hedge round it) and `props.firs` in build-data say where, `src/graves.js` what stands there. The paths and their surfaces are from OpenStreetMap; the plots along them are by rule, after two photos from the user and the southern tip of the aerial photo (all we have of it), where two paths were added by hand. The writing on the stones is unreadable on purpose: no names.
- The cemetery's service lanes are footways (`inGraves`), so no cars drive there. The beach is its own ground, `sand`, and slopes into the water in `src/ground.js` instead of ending in a quay (`sandy`).
- Compared with the aerial photo only south of about y 1240 and east of x 610: the terraced houses below the hill have flat dark roofs, the boathouses grey ones. North and west of that, roof colours, car parks and trees are by rule, since the tiles are missing (`--list`).
- Street level north of y 1150 and east of x −60: low tiles of the old town more than 700 m away are not drawn (`lowland` in main.js).

### The railway station, Godsbanen and the harbour (the south)

- `SYD` in build-data is the outline. The town stays flat at 0 here; the tracks lie in a cutting 5.6 m below it and rise to 4.6 m above the street at Spanien. In reality the ground itself falls towards the harbour.
- `src/rail-plan.js` is the plan, shared by build-data and the game: edges of the cutting, bridges, track height (`track`, `railTop`), `onDeck`, `inCut`, and `BLOCK`, the outline of what is built by hand. Change a height there and run `npm run data`.
- The pieces of street just before and after a bridge lie above the cutting too, though the map does not mark them: `network` in `src/life.js` gives them `u` as well. Without it a bus stands with one end 5.6 m down.
- Two levels: Bruuns Bro and Frederiks Allé above, the platforms and Værkmestergade below. `up` tells which one a car, bike or walker is on (`world.level`); roads on a bridge have `u: 1`. Always pass `up` to `world.height`.
- `src/railway.js` cutting, tracks, platforms, bridges, trains (one of four moves; it is in `post.out.things`); `src/station.js` Aarhus H and the train hall; `src/bruun.js` Bruuns Galleri, EY-Huset and the steel rings; `src/docks.js` crane, tanks, silos, chimneys, containers; `src/shapes.js` shared shapes. Each group has its own view distance in main.js (`south`).
- Trams run through the cutting: `deep`, `top` and `wire` in `src/tram.js` keep rails, pantograph and wire under the bridges.
- Round houses in the harbour count as silos (`silo` in build-data): `gone: 2`, drawn without windows. The harbour is asphalt (`QUAYS`), the rail yard `ballast`.
- Measured: outlines, tracks, platforms, bridges, roofs of the station, the glass roofs on Bruuns Galleri. Judged from the user's photos: facades, train hall, signs. By rule or guessed: containers, huts, lamps, the trains' look and timetable, tank heights without a number in the map. The inside of the shopping centre is not modelled.
- The aerial photo covers x −600 to 550 and y above about −840, and that part has been compared: roof colours, the round car park with its open middle, car parks (`southern` in build-data; the bus station and the station square are kept out), trees and scrub (`south` and `shore` in `crowns.json`). Godsbanen west of that and the rest of the harbour have not. The photo shows building sites at Frederiks Hus, RØST and by the round car park; what stands there now is from OpenStreetMap.
- Google Earth and Street View pictures were given for this area; they were not modelled from. That holds for those of the two bridges over Spanien too (30 December 2026). Mapillary has open pictures of both (CC BY-SA, panorama of 4 April 2025 at 56.150865, 10.210257); reference only.
- The two bridges over Spanien were rebuilt on 30 December 2026 after open pictures on Mapillary (peterleth, 4 April 2025). The northern one is one deck for all tracks (`DECK` in `src/rail-plan.js`): closed concrete with a high edge, and below it from the west a passage for people, one lane, and the broad way beside a row of columns. The freight line's is 7.4 m wide (`SPURHALF`), slender, on pairs of round columns.
- What stands below them is `WALLS`, `COLUMNS` and `PAIRS` in `src/rail-plan.js`, read by `src/railway.js`, by build-data (so that people keep clear) and by `src/life.js` (`walled`: the walls narrow the street for cars and bikes). After a change there run `npm run data`. Outlines are OpenStreetMap's, checked on the aerial photo; heights, thickness, sheet piles, boards and lamps are judged or by rule. The road signs on the northern side are one drawn sheet (`signs`), after the same pictures.
- The grass behind the sheet piles at its western end runs from their tops down to the ground (`SLOPES` in `src/rail-plan.js` keeps people out of it). The piles' backs are not drawn, so the grass must reach their tops.
- On 30 December 2026, before and after at two places there: 23.9 and 20.5 ms, then 23.4 and 20.2. With the road signs since added: 22.8 and 19.5. In about 500 s of traffic nobody went through a wall. When testing, keep the player off the roadway: the cars wait for whoever stands there.

### Things OpenStreetMap does

- `roof:orientation=across` means the ridge crosses the longer side of the house. `roof()` in build-data follows it, in the old town only.
- Small houses with a tagged colour or tiles that face a street (Møllestien) are houses, not sheds: see `describe` in `src/buildings.js`.
- Modern buildings are often many `building:part`s, one per group of storeys, stacked. Find them by name, not by one id.
- Two parts of one stepped building share walls; those are not party walls and need windows.
- `tunnel=building_passage` is a street under a house. `layer` and `bridge` say what lies above.
- `onIsles` in build-data marks the harbour islands: flat roofs and none of the old town's styles.
- Parks are often drawn as grass where the ground is really paved. Check the photo.
- Upper parts standing on a lower house have walls from that roof up, on the whole map (the wall loop and `minH > 2.5` in build-data).

### Modelling a landmark by hand

Look at `src/oe.js` or `src/magasin.js`. In short:

1. `const w = workshop(city, night)`, then `w.own([ids], () => true)` and `b.noRoof = true`, before `buildings()` and `roofs()` run.
2. Build with `w.kit(a, b)` along each wall. The outward side is to the **right** when going from a to b.
3. `w.finish(mat, tile)`; give a tile size when the thing is large, so far parts are not drawn.
4. In `src/main.js`: add the group to the scene, its `block` to `world.block`, and its materials to the weathering list.

Read positions and storey heights from `data/city.json` rather than typing them.

### Vor Frue Kirke in Ryesgade (Catholic)

`src/vorfrue.js`. Not to be confused with the old Vor Frue Kirke at Vestergade. Outlines and total height are from OpenStreetMap; the front, its windows, door and spire were judged from one photo the user gave; the roofs' colour, the small dormers and the bays of the aisles from the aerial photo. By rule: the north and south sides below the roofs, the transepts, the choir and the glass. The houses round it are one outline for the whole block in the map, so their roofs cannot be coloured one by one.

### The cathedral's east end, from outside

`src/domkirke-east.js` owns the 17 parts OpenStreetMap has east of the tower, and the nave's roof: one ridge at 30.2 m, the transept with stepped gables, four small cross roofs on either side, round stair turrets, chapels. After three photos from the user. By rule: the number of steps, the blind windows, the northern side.

### Trees

`src/trees.js`: a stem that runs through the crown, branches all the way up, leaves in clumps at their ends. `KINDS` sets each kind's shape as shares of its height. Leaves keep their real size; `leavesLite` and `leavesFar` have fewer, larger ones. Reworked on 27 December 2026 with the same number of triangles (about 1200 for the leaves of a small tree, 2200 for a large one) and the same frame time. Shapes are from general knowledge: the picture in the user's report was from Street View and was not modelled from.

### Inside the cathedral

- The inside is a scene of its own, not part of the town. Nothing of it (about 55 KB gzipped) is fetched before somebody on foot is within 45 m of the west door; then a worker builds it in about a second. After 20 s more than 160 m away it is thrown out again. ARoS works the same way.
- `src/inside.js` is the doors of every such house: loading, the view through the opening (the inner scene drawn from the player's own eye into a small picture, only near the door), and the change of scene behind a short dark blink. A house is a plain object: `src/church.js` is the cathedral's, `src/aros-door.js` that of ARoS. The list is in main.js. While `nave.inside`, `tick` in main.js runs `indoors` instead: the town stands still and is not drawn. `p.indoors` gives the walker the church's walls (`src/foot.js`). Whoever is moved more than 2.5 m at once, or stops walking, is out.
- The view through an open door is drawn anew whenever the eye has moved enough to see it (until 28 December 2026 only every 20th picture beyond 14 m, so the perspective lagged), and only the part of the opening that is in the picture (`part` in `src/inside.js`), which keeps it sharp close by. Its material writes alpha 2 for `src/taa.js`.
- `src/domkirke-plan.js` measures and where one can walk; `src/domkirke.js` the shapes and the light (runs in the worker, so no `document`); `src/domkirke-art.js` altarpiece, paintings, memorials and scrolls on one drawn sheet; `src/domkirke-room.js` the shader and the scene; `src/church-sound.js` echo and organ, all synthesised.
- Its coordinates: u from the west front towards the altar, w to the north, z up. `toChurch` and `toTown` in church.js convert.
- Light: two grids of 78 × 15 × 42 points, one for daylight from every window and one for the candles, worked out once. The hour and weather only change their colours (`HOURS` in church.js). The one real lamp is the sun, whose shadow is redrawn only when the sky changes. `outer` and `lid` in domkirke.js are walls only the sun sees: without them light drips through the seams of the vaults.
- From the plan of 1873, scaled to our outline: piers, aisles, transept, choir, apse. Judged from photos (the parish's press photos and one from the user, reference only): heights, organ, pulpit, font, screen, altarpiece, chandeliers. Simplified or by rule: all figures and paintings, which memorial hangs where, the writing on them, the colours of the great window, the side chapels (left out), the music.
- Chandeliers, memorials in relief and the chairs in the northern arm (`src/domkirke-brass.js`), striped ribs, painted vaults, flagstones and the large painting in the transept are from 28 December 2026, after three pictures from the user. The clip in the Tour flies close past the chandeliers: keep them within 0.9 m of their middle (`npm test`). Polished brass mirrors a made-up church (`gMetal > .9` in the shader). By rule: scrolls, leaves, figures. Before and after: 7.3 and 7.6 ms per picture, 139,000 and 356,000 triangles.
- To look at it: `scripts/church-look.js` (`await c.into(); c.at(u, w, height, to u, to w, to height)`). Overlapping faces: `await z.scan({ scene: dev.nave.inn.scene })`; what is left is white wall on white wall.
- On 26 December 2026, 1512 × 770: 7 to 8 ms per picture inside, against 20 to 33 in the town in the same sitting; the view in the door 0.3 ms.

### Inside ARoS, the Dome and the rainbow panorama

- The Dome (James Turrell, opened June 2026) has no way in from outside: one gets there only through the tunnel from the lower hall of ARoS. The arch in its mound is a closed door. The user said so on 26 December 2026.
- `src/aros-plan.js` measures, floors, stairs and doors, shared by the worker, the page and the outside; `src/aros-inside.js` shapes and light (worker); `src/aros-art.js` the pictures on the walls, all our own drawings, never copies of real works; `src/aros-room.js` shader, scene and visitors; `src/aros-door.js` light by the hour, the Dome's colours (`SHOW`), the lift, visitors' places; `src/aros-sound.js`.
- Coordinates: s along the front from the west, t in from the south front, z up. `toHall` and `toTown` convert. Heights: lower hall −4.7, entrance 4.8, galleries 10.6, 16.3 and 22, roof 29.5, ring 33.35.
- Two kinds of light in one shader: the museum from two small grids (sky, lamps); everything below ground in the tunnel and the Dome (`gDeep`) from a formula, so that it can change colour every moment. The town outside the glass ends is two pictures of the real one, taken when one comes in or the sky changes (`look`).
- Roof, ring and the two ramps are "ledges" (`LEDGES`): places in the open town the map does not know, with their own floor and edge. In the ring one stands in the real town, so it costs what flying there costs. `tend` replaces the simple figures in the ring by real visitors while one is up there.
- The lift is a small panel (`#lift`): click, touch or number keys, caught before they reach the places on the map.
- Measured: outline, the glass gap, the ring, the round stairhead, the Dome's place. From articles: the Dome's 40 m, its opening of 6 m with a lid (closed when it rains), the ring's 150 m. Judged from photos: the hall, spiral stair, balconies, storey heights, the Dome's seats and colours. By rule or guessed: which gallery holds what, the rooms' plan, the tunnel's exact course, where the openings between the Dome's seats lie (one faces the tunnel), the lower hall, the order and pace of the colours, the stair from the top floor to roof and ring, the visitors.
- To look at it: `scripts/aros-look.js` (`await a.into(); a.at(s, t, height, to s, to t, to height); a.tone(3)`). To test every door, stair and floor: `scripts/aros-walk.js`.
- On 26 December 2026, 1512 × 770: 6 to 8 ms per picture inside, 24 in the ring, 26 to 28 in the town beside it. The start of the game grew by 12 KB gzipped for both insides; ARoS itself is 58 KB, fetched near its door.

### ARoS from outside, and the view out of it

- What one sees through ARoS' glass from the street is a simple copy of the hall in `src/aros.js`, with the curves, floors, bridges and stair of `src/aros-plan.js`. Change a storey there and both follow. Everything must stay behind the glass, and its roof needs beams that show from below.
- The town behind the glass inside is taken from the height of the floor one stands on, anew at each floor (`look` in `src/aros-door.js`). Until 30 December 2026 it was always from 13 m up, which felt far too high at the entrance.

### The other rooms, Dokk1's terrace and Salling Rooftop

- `src/halls.js` is the table of eight rooms: Markedshallen in Nicolinehus (below), Rådhuset, Aarhus Teater, the tropical house, Dokk1, Musikhuset, Sankt Nikolaj (the crypt church below Vor Frue Kirke) and Møntmestergården in Den Gamle By. All share one shader, one worker and one kind of light; the cathedral and ARoS are older and have their own.
- A new room: `src/hall-<id>.js` with `build()` that returns `h.done(…)`, a line in `HOUSES` in `src/hall-work.js`, one in `HALLS`, and three in `src/places.js` (`AREAS`, `LOOK`, `INSIDE`).
- Coordinates: u in through the door, w to the left, z up from `base`. A wall from a to b is seen from its left. A hole lower than 1.9 m still stops people; give `stop: false` and use `h.stop` where a wall is made of two pieces.
- Light: `bake` in `src/hall-shapes.js` follows 48 rays from each point of a grid through two bounces, once for the sky and once for the lamps. The hour only changes their colours. `glow` and `bright` in `HALLS` set how strong they are.
- The town behind the glass is a cube picture of the real one, taken when one comes in or the sky changes. So a window far from that point (`view`) shows it slightly shifted. A fourth number in `view` is the height of level ground outside: then the shader (`far` in `src/hall-room.js`) finds the spot of the ground one would really see, the picture is taken from the eye's height, and again when one goes up or down 1.8 m (about 0.13 s). The foyer, the theatre and the town hall have it since 30 December 2026; before that the ground seemed to lie several metres too low. `byDoor` is a second place for whoever stands near the entrance.
- Measured: outlines, storey heights and doors as in the map. From photos seen online (sources in each file; none is kept): materials, colours, stairs, galleries, lamps. By rule or guessed: furniture, books, pictures (our own drawings), visitors, rooms behind closed doors. Vor Frue Kirke has three churches; only the crypt can be entered. The merchant's rooms in Møntmestergården put a parlour and a grocer's shop from different houses of the museum side by side.
- Dokk1's door is up on the terrace. `src/ledge.js` makes the terrace and all four fans of steps walkable; the street below stays as it was. Floors there are worked out on a grid the first time one steps up (about 25 ms).
- Salling Rooftop is in the open town, not a scene: a ledge like the ring of ARoS. The lift stands in Søndergade by Starbucks (its place there is made up) and in the glass pavilion on the roof. A ledge's `gate` is such a lift. Outline and height are from OpenStreetMap, which puts the roof at 20 m. `src/rooftop-plan.js` has all levels (`DECK` 20.62, `HIGH` 24.2, `LOOK` 25.1) and what one can stand on, `src/rooftop.js` the look: seat boxes of timber, a tiled plaza, stage, terraces, lookout stair, pines. The plan was redone on 27 December 2026 after the user's photos; positions are judged. It is fetched last of all and its guests exist only while somebody is near.
- The narrow walk that juts out over Søndergade is `BRIDGE` in `src/rooftop-plan.js`: 3 m wide, boards with gaps on dark steel, clear frameless sides, and one square pane only at the far end. After two photos from the user; its length (7.4 m) is judged.
- Dokk1 (`src/hall-dokk.js`, 27 December 2026) is after nine photos from the user: the ramp of four parts climbs towards the harbour with the stair along its side, the hall with Gongen lies above it, information desks below the copper globes. Furniture and shelves are placed by rule.
- Musikhuset's foyer (`src/hall-foyer.js`) was rebuilt on 30 December 2026 after a plan of the house and a photo from the user, beside the five of before: 25 m deep, bar and long balcony at the right-hand end as one comes in, a stair in the middle, stage and piano to the left. The glass stands upright to the eaves and only the strip above leans in, as outside; PH's lamps hang in rows. Measured from the plan: depth, where bar and stair lie. Judged: storey heights, the lamps' exact places. The side arms and the newer lower foyer are left out.
- `eye` in `src/halls.js` is how much light is let in: the mean light where one stands is brought down to .62, over about half a second, never up. Do not brighten a room by raising `glow` until it clips; the town hall was blown out that way. The panes behind a room's doors are drawn too, so that one does not look out into nothing.
- In every room the scan for overlapping faces (`z.scan({ scene: dev.nave.inn.scene })`) left only specks on 27 December 2026. Put boxes that stand on a wall 2 to 3 cm into it.
- The theatre's auditorium (`src/hall-teater.js`) is after four photos from the user (27 December 2026): gold-brown damask, two fronts of cream and gold relief on thin white columns, crystal lamps in each bay, brown leather seats, dark doors, a dark disc with swans in the ceiling, a closed gold curtain. The ornaments are our own, by rule. There is no third ornamented front: above the upper tier are only walls and the control box.
- `picture()` in `src/stuff.js` turns every picture the right way round, whichever way its wall runs. Only names in the sheet's `pairs` (the cathedral's symmetrical ornaments) may be mirrored. Never put anything with lettering there.
- The large map has a switch at the top left: Outside, Inside. Inside shows the rooms as markers and as a list. Places with `inside` are there; those in `OPEN` (`src/places.js`) are on both sides. It opens on Inside when one is in a room.
- To look: `const h = await import('/scripts/hall-look.js'); await h.into('teater'); h.at(u, w, z, to u, to w, to z)`. To test every door: `scripts/hall-walk.js`, on a freshly loaded page.
- On 26 December 2026, 1400 × 800: 6 to 9 ms per picture in the rooms; Salling's roof adds 0 to 2 ms to the town, measured with and without it in turn. The start grew by about 6 KB gzipped; a room is fetched near its door.
- `worker: { format: 'es' }` in `vite.config.js` is needed because the worker fetches the room it is asked for.

### The southern harbour quarter, Comwell, De Fem Søstre and Domen

Built 28 December 2026 after pictures from the user (reference only).

- `src/mindet.js` (Mindet 6), `src/sydhavn.js` (TRÆ, the red bridge, Kulbroen, Kultårnet, Höfn, Kulhuset, RØST, Akson Tower), `src/citytower.js` (Aarhus City Tower with Comwell), `src/dlg.js` (De Fem Søstre on the grain pier), `src/domen.js` (the dome on Pier 2). `src/sydhavn-plan.js` says which houses each draws, and where one can walk on Kulbroen and its bridges.
- They are fetched one after another once all houses stand (`raise` in main.js), not at the start. Until then their plain stand-ins show (`wait` in `src/distant.js`). A new one needs its ids in the plan, a `raise`, and a place in `coming` and the skip list in main.js.
- Akson Tower's towers begin at 25.3 m in build-data, where their base ends. With towers from the ground up the base lost its wall below them, since a wall inside a taller house is left out.
- What the map lacks as a house but flying should meet (`DLG.tall`, `DOME.tall`) is added to `solid`, and needs `y` and `roof`.
- `growth` in `src/hedge.js` puts leaves on roofs, walls and tubs.
- Measured: outlines, the bridges' lines, the dome's circle and height. Judged: the rest of what a picture shows. By rule: sides no picture shows. Each file's first lines say which. The user also sent Google Earth pictures of the pier and De Fem Søstre; they were not modelled from. Only Kulbroen and its bridges can be walked on; the dome and City Tower's terrace cannot be entered.
- On 28 December 2026, phone settings, last commit and this in turn, twice: station 10.3 and 13.4 ms, then 10.4 and 10.6; Sankt Clemens Bro 10.2 and 10.8, then 10.1 and 10.2; at the dome 7.6 and 7.6, then 8.5 and 7.7; at City Vest 8.8 and 9.2, then 10.8 and 9.0. Computer settings were only compared at the station, before City Vest and the dome: no difference.

### Prismet and Lighthouse

- `src/prismet.js` (30 December 2026) is after three pictures from the user: two glass prisms on a dark core, sloping glass roofs, the low brick house beside them. Outlines and the dark core's height from the map, the roofs' fall from the aerial photo; storeys, bays and colours judged; the northern side and what stands on the roofs by rule. No tenant's sign.
- Lighthouse and its wings in `src/oe.js` were redone the same day after two pictures: white bands that branch and join, glass balconies, bluish glass. The outline of each storey is the map's; how the bands branch is by rule.
- The panes of hand-made houses cast shadows (1 January 2027): these houses are hollow shells, so until then the sun shone through them and only their frames lay on the ground. Clear glass with a real hall behind it (Musikhuset, railings, shelters) is made elsewhere and still lets the sun in. With and without in turn at Lighthouse, 1200 × 680: 22.7 and 23.0 ms, then 17.1 and 17.2. The station could not be measured reliably that day.
- `paneMesh(glass, coat)` in `src/rooms.js` gives a pane a coating: colour and how much it mirrors.
- Panes that stand back from a facade need a face above and at the sides, or one sees the sky through the slit (TRÆ, `wide` in `src/sydhavn.js`).

### Seven named houses

Built 30 December 2026 after open pictures on Wikimedia Commons and Mapillary (reference only): Mejlborg, Toldboden, Europahuset, Ridehuset, the police station (`politi.js`), Sankt Johannes Kirke, and in the outer town Sankt Pauls Kirke (`src/marks/pauls.js`).

- `src/named-plan.js` says which houses the first six draw and where they are; main.js fetches them with `raise` once all houses stand, and their plain stand-ins show until then. `src/masonry.js` has what they share: round-arched friezes, rose windows, stepped gables, turned spires.
- A pitched roof with `verge: 0` lies in the plane of its own gable and flickers: use .03. Where a gable has a window, let the roof end .6 m behind it, or its own gable stands behind the glass.
- Toldboden's tower starts 6 m up, on a low part between the wings. That part needs its own walls: until 30 December 2026 it had only a roof, and one looked in below the tower.
- Sankt Pauls Kirke stands on ground that climbs 2.5 m; the front decides its height, and the parish hall has its own.
- Measured: outlines, and heights where OpenStreetMap has them. Judged: the rest of what a picture shows. By rule: sides no picture shows. The coat of arms at the police station is left out.
- Same day, 1400 × 800, before and after in turn, twice, at five of them: 35.3 to 37.0 ms and 35.6 to 37.9.

### Seven more named houses

Built 30 December 2026, wired like the seven above (`src/named-plan.js`, `raise` in main.js): Smykkeskrinet, Retten i Aarhus, Ceres Panorama, Scandinavian Center, Badeanstalten Spanien, Vor Frue Kloster with the old Vor Frue Kirke, and Aarhus Brandstation. After open pictures on Wikimedia Commons and Mapillary, reference only; each file's first lines say what is measured, judged and by rule.

- The door to the crypt church lies in the southern wall of the choir (`HALLS` in `src/halls.js`); keep that wall free of buttresses there.
- That door is drawn in `src/kloster.js` too, closed, for whoever is further away; `src/inside.js` hangs the open one in front of it.
- `lights` in `src/masonry.js` makes groups of narrow windows between stone posts. `bare` in `pitch` (`src/marks/kit.js`) leaves out a gable that the house draws itself; two in one plane flicker.
- Ceres and most of Scandinavian Center have no aerial photo, so their roofs are judged from the street.
- The shield on the fire station is plain on purpose. Its yard is asphalt (`FIRE_YARD` in build-data, from the aerial photo), and two fire engines stand there: see "Ambulances, police cars and fire engines".

### Sixteen more named houses, and filling stations

Built 30 December 2026 after open pictures on Wikimedia Commons and Mapillary, reference only. Wired like the seven above, or as landmarks in `src/marks/` (Langenæs, Marselisborg Gymnasium, Hasle Vandtårn). Each file's first lines say what is measured, judged and by rule.

- Godsbanen (`godsbanen.js`) was redone the same day after six pictures from the user, since its roof had been far too flat. The culture house is one folded sheet, `P` and `T`: a peak at 15.8 m in the south-west, steep down to the ground beside the doors of 3A, and the same turned round at 10.2 m towards the court. Where it folds is OpenStreetMap's; eight round windows were placed by fitting a camera to one of the pictures. The sheds' slope and heights and the old house are from the city model (its zero lies 3.6 m below ours; the ground there is about 0.9 m lower still). Peaks judged, to about a metre. The hut in the yard is in the map only by its outline. The roof cannot be walked on yet; Mapillary has no picture from up there.
- VoxHall is the hall in Vester Allé; Atlas is the one in metal mesh by the river. Turbinehallen proper is the gabled brick hall. Jægergården is from 2008, newer than the city model, so its height is judged.
- Marselisborg Gymnasium has one open picture only; most of it is by rule. Mejlgade 8B, part of Aarhus Katedralskole, is left an ordinary house.
- Hasle Vandtårn stands on its stem: `SPLIT` in `src/marks/plan.js` makes only that part solid, so one can walk below the bowl.
- The car park behind Prismet (`src/prispark-plan.js`): turquoise ovals and small white letters on the asphalt, laid by `parkPaint` in `src/ground.js`. **There is no filling station there any more**: the pictures of 2016 show one, the aerial photo shows it pulled down, and the user confirmed it. Its ground is gravel. Compare old street pictures with the aerial photo before building.
- `src/marks/tank.js` builds nine filling stations from the table `STATIONS`: Nordre Ringgade, two on Randersvej, Skanderborgvej by Marselis Boulevard and in Viby, two on Søren Frichs Vej, Viborgvej, and since 2 January 2027 Silkeborgvej in Åbyhøj (a price list online still had it in October 2026), with its car wash (`wash`), after pictures of 2017 from Mapillary (tryl, `data/references/uno`, reference only). Measured there: outlines. Judged: heights, colours, where board and masts stand. By rule: prices, far sides. In `MARKS` such an entry has `with: 'tank'` (whose module) and `minor` (not counted among the landmarks). Another one needs a line in both, and in `YARDS` if the map has no asphalt there. Their shops are the map's own houses. No company's name, mark or logo. The canopy is `open`, so cars drive below it; columns and pumps block.
- Some 32 stations are in the map; the others have only a plain roof. Until 2 January 2027 all 74 roofs without walls in the outer town (`open: 2`, `building=roof`) were drawn as small houses with walls and windows; now `canopy` in `src/buildings.js` gives them an edge on thin posts, by rule, and `ward.mjs` a height by size. The posts do not stop anybody. Those of the inner town (`open: 1`) are as before.

### Institut for (X)

Built 30 December 2026 at the user's wish, behind Godsbanen: `src/ix.js`, wired like the named houses (`ix` in `src/named-plan.js`), with the car park P-hus Nord and three of the railway's halls beside it.

- `HOUSES` is the table: one line per OpenStreetMap id with colour, material, what stands on top, terrace, stair, deck. Containers are folded sheets, not flat boxes.
- Measured: every outline, the pond, the boardwalk, the paths and the concrete to skate on. Judged from five pictures from the user and Mapillary (tryl, January 2020, and pictures of the car park from 2025; reference only): colours, storeys, the tower at the entrance. People build there all the time, so 2020 and today differ. By rule: most windows and doors, tubs, planks, where the poles stand, the halls. The original paintings and tags are drawn by `src/graffiti.js`. All four sites share a single sheet and each has one mesh. Keep the material shared when the bridge unloads.
- The ground is `IX` in build-data (gravel, with the map's patches of grass). The pond is `PONDS` there and a lake with `quay: 2`: its water lies .42 m below the ground (`layWater` in `src/ground.js`), without railings or stones.
- Same day, 1400 × 800, without and with it in turn, twice: 32.4 and 34.7 ms by the pond, 22.4 and 23.3 in the middle, 26.7 and 29 from the air, 22.8 and 23.6 from 170 m away. 10 KB gzipped, fetched once all houses stand.

### Eighteen places the user asked for (30 December 2026)

After open pictures on Wikimedia Commons and Mapillary, reference only (`data/references/twenty`, with `credits.json`). Each file's first lines say what is measured, judged and by rule; where no picture shows a side, it is by rule.

- In the inner town, wired like the named houses: `src/aarch.js` (Arkitektskolen, with A-Huset, C-Huset and ONSITE), `koen.js`, `folkestedet.js`, `kaserne.js`, `kommune.js` (the two old wings of Kommunehospitalet; the rest stays ordinary), `klintegaarden.js`, and Filmbyen's office house in `turbinehallen.js`. In the outer town, as landmarks in `src/marks/`: Sjette Frederiks Kro, Christianskirken, Møllevangskirken, Hasle Kirke, Gammel Åby Kirke, Thors Mølle, Ballehage Søbad, Villa Kampen, Frederikshøj.
- Of the user's list, Erhvervsarkivet (`Smykkeskrinet`) and the psychiatric hospital in Risskov (`Bindesbøll Byen`) stood already.
- Hasle Kirke was corrected the same day after enlarging its best street picture: tower gables to west and east, nave and choir of dark granite, only the porch stepped. Enlarge a distant picture before building from it.
- Least is known of Hasle Kirke, Frederikshøj, ONSITE and A- and C-Huset: only street pictures from Mapillary.
- Møllevangskirken's tower is a small zigzag outline of its own in the map (279081437); its four blades are extruded from it.
- Thors Mølle: the yard decides the floor, since the ground climbs up to 2 m behind it. By the highest corner it hovered.
- `bands` (stripes that stop at the windows) and `mansard` are in `src/masonry.js`. `laidOn` takes a negative `o` for a window set back in a recess.
- Same day, 1400 × 800, the last commit and this in turn, twice (the very first run left out, the computer was busy): station 25.2 and 24.2 to 25.0 ms, Sankt Clemens Bro 27.0 and 27.2; beside the new houses 0 to 2 ms more. About 2 to 4 KB gzipped each, fetched when needed.

### Twenty more places (31 December 2026)

The user's list `data/references/NEXT-20.md`, after pictures from the user first of all (`data/references/user20`), then Wikimedia Commons and Mapillary (`data/references/next20`, with `credits.json`, `mapillary-used.txt`); reference only. Each file's first lines say what is measured, judged and by rule.

- In the inner town, wired like the named houses: `hotels.js` (Hotel Ritz and The Mayor), `rutebil.js` (the bus station), `streetfood.js`, `romerhus.js`, `bestseller.js`, `connection.js` (the fountain Endless Connection), `ostbane.js`, `biograf.js`, `meulengracht.js`, `sejl.js`, `ship.js`. The two hotels are built at the start and not later, since the game begins before them. In `src/marks/`: `viby.js`, `ringgadebroen.js`, `blixens.js`, `ole-roemer.js`, `skansen.js` (also Skansepalæet), `skole.js` (Frederiksbjerg Skole), `marselis.js`, `bunkeren.js`, `travbane.js`.
- Skansepalæet's name stands on another house in OpenStreetMap than the one in the pictures; the right one was found by its numbers in Heibergsgade.
- In the kit `k.wall` cuts out the openings drawn so far that lie in it; those that lie elsewhere wait for their own wall (since 1 January 2027; before that the first wall took them all and turned inside out, as at Hotel Ritz).
- Ringgadebroen stands on arches of its own (`ARCHED` in `src/marks/plan.js`), so `scripts/raise.mjs` leaves out its plain pillars and gives roadways and pavements one even profile; each by itself they lay up to 1.3 m apart. In reality the bridge is some metres higher.
- Where two raised streets cross high above each other, the upper one counts (`look` in `src/over.js`). Until 31 December 2026 it was the one whose middle was nearer, so at eleven crossings whoever was on the bridge could come down to the street below, and the railing had a gap (`goesOn`). `npm test` checks the bridge.
- `BARE` in `plan.js` now keeps scattered trees away too, not only cars; `YARDS` counts in a tile's stamp.
- `skirt`, `gable` and `bay` in `src/masonry.js` are roofs with a break, stepped or plain gables, and bay windows.
- Kampanilen (`src/kampanilen.js`) was written by another agent and got a new skin on 31 December 2026 after three photos from the user. `facet` works out each folded face a storey at a time: everything is cut to the face, so windows go on round a fold, and at the corners open loggias and glazed rooms take turns. The clock shows the real time. Measured: outlines and height. Judged from the photos: the pattern of openings row by row, colour, where the folds begin. By rule: the sides no photo shows.
- What stands below a raised street needs level 0 in `t.stop` (`src/marks/kit.js`), or it pushes those on the bridge over the edge, as the pillars of Ringgadebroen did.
- Same day, 1400 × 800, before and after in turn, at least twice (once at Kampanilen), at fourteen places in the old town and by the new houses: 17.4 to 31.4 and 16.3 to 33.2 ms, 0 to 2 ms more. Flying away and back left nothing behind.
- At the racecourse no race is run. Company names, murals and tags are left out.

### Nicolinehus, its food hall and the containers (31 December 2026)

After seven pictures from the user (reference only) and the aerial photo. `src/nicolinehus.js` is the look, `src/nicolinehus-plan.js` what was put right in the map: the arcade on Strædet, the low roof in the northern yard, the front of the low wing, and `site(s, n)`, places on the open ground across Johanne Bergs Gade. build-data reads the plan too, so run `npm run data` and `npm run outer` after a change there.

- Each storey is a part of its own in the map. Walls that lie on one line are gathered over all storeys (`lines`), so that windows stand above each other. Terraces, planters and furniture on the steps are here and no longer in `src/terraces.js`.
- Measured: outline and height of every storey, the roofs' plan. Judged from the pictures: brick, bands, ribs, two widths of window, where balconies start and stop, the ground floor, the containers' colours and places. By rule: which window sits in which bay, which terrace has furniture, planting.
- The containers are an exception to "no building sites": the user asked for them.
- Markedshallen (`src/hall-mad.js`, `mad` in `src/halls.js`) can be walked into from the arcade. From a picture through the window: black band, slats, paper lamps, counter along the glass, lit shelves, tanks. By rule or guessed: depth, order of stalls, furniture. Stalls are named after what they sell, never after the real ones.
- Same day, 1400 × 800, with and without the house in turn, three times, right in front of it: about 28.4 and 26.8 ms. Its stand-in counted, two rounds: 24.1 to 27.1 before, 27.6 to 31.1 after.

### Twenty more places, second list (31 December 2026)

The user's list `data/references/NEXT-20-2.md`, after the 179 pictures beside it (`next20-2`, with `credits.json` and `sources.json`; reference only). Each file's first lines say what is measured, judged and by rule.

- In the inner town, wired like the named houses: `vesterbro.js`, `moelleparken.js`, `hipsterhoej.js`, `perle.js` (Havnens Perle), `elviras.js`, `via.js`, `traehavn.js`, `regina.js`, `grundfos.js`, `salling.js`, `havnebad.js`. In `src/marks/`: `systematic`, `basecamp`, `laessoe`, `dmjx`, `campus` (Sports- og Kulturcampus), `aabyhoej`, `skoejtehal`, `arena`, `stakladen`.
- `src/squares-plan.js` is the ground of the three squares, read by build-data as well: run `npm run data` after a change there. `src/outside.js` has tables, parasols and tubs.
- Havnebadet's walls and Hipsterhøjen can be walked on: `BATH` and `HIP` are ledges. `npm test` walks both.
- The wooden ships are the table `WOODEN` in `src/boats.js`, read off the aerial photo; their rigs are by rule.
- An `own` house whose height comes only from its parts stands as a bungalow in the far view and for flying: give it a height in `TAGS` (Læssøesgades Skole, the ice rink and the arena had 3 to 7 m). `npm test` checks the school.
- `win` in `src/kit.js` with `cols: 0` or `rows: 0` has no bars there; before that it gave corners that are no numbers.
- Lamps from `t.bulbs` in an inner house need `shop.moving`, which `src/workshop.js` now runs; until then those at the bus station never lit.
- Trams: the height along the line is evened out in `src/tram.js`. Read cell by cell it made them hop, up to 8 cm in 19 cm of way, now 1.5.
- An alarm that sounded while one changed to flying stopped the game (`alarm.tick` without a player). Mended the same day.
- Left out: Sportens Hus (a building site), BaseCamp's forecourt of yellow brick, murals and company marks.
- Same day, 1400 × 800, before and after in turn, twice at four places and once at six more: 0 to 1.9 ms more per picture of 19 to 28. In the first seconds after the start, while the houses are built, 6 to 7 ms more. Flying away and back left nothing behind.

### Twenty more places, third list (31 December 2026)

The user's list `data/references/NEXT-20-3.md`, after the pictures beside it (`next20-3`, with `credits.json` and `sources.json`; reference only). Each file's first lines say what is measured, judged and by rule.

- In the inner town, wired like the named houses: `moellestien`, `paradis`, `mediehus`, `havnehusene`, `storehavnehus`, `centralvaerkstedet`, `brobjerg`, `knudris`, `mejlen`, `trods`, `mengel`, `jyske`, `skou`. In `src/marks/`: `amtssygehus`, `langenaes-kirke`, `vestervang`, `marselisborgcentret`, `helligaand`, `fredenskirken`, `kapel`.
- `SPLIT` opens the passages through Aarhus Amtssygehus and Vestervang. `npm test` checks them.
- A piece of a long house without a measured height takes that of the nearest measured piece (`said` in `scripts/ward.mjs`). Ponds tagged `intermittent=yes` stay grass.
- Boxes on roofs were typed in by hand and hung out over the facade at Scandinavian Center, Jægergården, the police station and City Tower; Trods Katholm's red roof was turned inside out. After placing something on a roof, look at it from above.
- The small boats by the pontoons in Bassin 7 are gone, as the user asked. The car on the roof of Havnens Perle is an ordinary one (`ROOFCAR` in `src/named-plan.js`, drawn by `src/life.js`), also their wish.
- A sheet with lettering must not be `DoubleSide`: seen from behind it is mirrored. Give each side its own face, or a plain back. The numbers at the bus station were mirrored on both faces until 31 December 2026; `npm test` checks them.

### Twenty more places, fourth list (31 December 2026)

The user's list `data/references/NEXT-20-4.md`, after the pictures beside it (`next20-4`, with `credits.json` and `sources.json`; reference only). Each file's first lines say what is measured, judged and by rule.

- In the inner town, wired like the named houses: `atlantic`, `pressejernet`, `postpalaeet`, `nikolaj`, `arrest`, `ceresplaza` (its heights in `ceresplaza-plan.js`), `kollegiet`, `aeggepakkeriet`, `gruppe38`, `generationernes`, `pakhusene`, `nordrekapel`, `knudstorv`, `klostertorv`, `jaegergaard`, `frederiks`. In `src/marks/`: `troejborg`, `charlottehoej`, `aabytorv`, `tangkrogen`.
- The block at Sankt Knuds Torv is one house of three storeys in the map. `scripts/sunk.mjs` cuts out the two tall corners and the cinema's house; `keep` there leaves the rest an ordinary house, and a negative drop makes a piece taller.
- Jægergårdsgade: the map does not say where one house of a row ends. How the northern side is shared out is by rule; the southern side stands in the outer town's tiles.
- Trøjborg Centret is one outline too: `SPLIT` and `STEPS` in `src/marks/plan.js` give its parts their heights for flying and the far view.
- Tangkrogen: the weed lies where the sand meets the water. The sand falls away outside the coast's line (`SAND` in `src/ground.js`), so stones and weed there need its height. `t.reeds` takes `low` for lyme grass.
- `inset` and `tray` in `src/masonry.js` are an outline drawn in by its own distance for each side, and a balcony like a tray.
- Left out: the circus, company names and prices, the inside of the shops and the cinema's halls.
- **Within 160 m of the inner map's edge `hideFar` took the player for somebody in the outer town and drew hand-made places up to 2.5 km away.** At Frederiks Plads that was 1.9 million triangles too many, 4 to 7 ms. For these places the rim is now 0 (`wide` in main.js).
- `aloft`, `up` and other short names in main.js are easily taken already: run `node --check src/main.js` before saving there.
- Same day, 1400 × 800. The new houses shown and hidden in turn at five places: between 0.8 ms less and 1.1 more. The last commit and everything since, in turn, at Klostertorvet, Sankt Knuds Torv, Ceres Plaza, the station and Frederiks Plads: 24.2 to 32.8 and 26.3 to 35.3 ms, 1 to 3 more. In the outer town (measured before the mending of `hideFar`) 1 to 3 more. Phones and Low were not measured.
- Flying away and back: no block was there twice. What differs in number is tiles kept or let go at the rim, so compare the blocks themselves, not their count.

### The corner of Ceres Plaza by Prismet (2 January 2027)

The office house of 2018 and the yellow front of the brewery before it, `src/ceresfront.js`, drawn together with the rest of Ceres Plaza. After four pictures from the user first of all, then Wikimedia Commons (Kenny Arne Lang Antonsen, CC BY-SA 4.0) and Mapillary (tryl, beer119, mapnerd_dk), in `data/references/ceres`, reference only. The model of 31 December 2026 was wrong there: two rows of arches all the way round.

- OpenStreetMap has the whole block as one outline. `SHAPE` in `src/ceresplaza-plan.js` puts five of its pieces right; run `npm run data` after a change. `pt(s, o)` there is metres along the street front from its western end, and out towards the street.
- Measured by fitting three street pictures and the aerial photo, to about half a metre, in places a metre: outline, storeys, piers, arches. Judged: how far the old front stands out (2.6 m before the ribs), colours, the folds of the metal. By rule: which window is wide or narrow, the machines on the roof, most of the southern ground floor. Left out: tenants' signs.
- The gate in the old wall is open; `npm test` checks that no house blocks it.
- Windows in `ribs` keep .75 m from a corner, or the ledges there stand before glass.
- Same day, 957 × 1149, all of Ceres Plaza shown and hidden in turn, three times, right in front of it: 21.9 to 23.1 and 21.5 to 21.8 ms.

### Five places of the fifth list (1 January 2027)

Numbers 1, 2, 4, 6 and 9 of `data/references/NEXT-20-5.md`, after the pictures beside it, two of Wormhus from the user, and open ones on Mapillary (`next20-5m`, reference only). Each file's first lines say what is measured, judged and by rule.

- In the inner town, wired like the named houses: `wormhus.js`, `officersbygningen.js`, `aarhusgaarden.js`, `hejmdal.js`. In `src/marks/`: `aakollegiet.js`, whose blocks are `SPLIT` and `STEPS` in `plan.js`; the map has two outlines without heights. There is no aerial photo of it here.
- Banken, the food hall in Wormhus, has its plain name over the doors, as the user asked; no logo. Its tables stand at 1.72 m, the boards of the bridge.
- A wall on a curve must run on behind the last pilaster: at Wormhus it stopped 20 cm short and one saw the sky through the house.
- Left out: the sunken yard at Hejmdal, the drawings on Banken's panes, the inside of the food hall.
- The city guide shows the new stadium, which is still being built: opening planned for 24 or 25 March 2027. Change that text (`src/guide-data.json`, `src/guide-en.json`) once it has opened.
- Same day, 957 × 1149, each house shown and hidden in turn, twice: 19.7 to 33 ms without, 20.4 to 32.6 with; 0 to 2 ms more on average. 2 to 5 KB gzipped each, fetched once the houses stand. The Kollegiet leaves nothing behind. The start was not compared.
- The map's own words are English always; the language button is for stories and names. `L` and the button "Random place" work from the open map, which then closes.

### Stand-ins for houses that come late

A place fetched with `raise` has plain stand-ins of its own (`b.late`, `LATER` in main.js; `late` in `src/distant.js`), shown until that place has come. Until 1 January 2027 one tile of 110 m shared them, so the station's simple roofs stood through the finished station for the first 10 to 15 s, until its last neighbour had come. A new place needs only its line in `src/named-plan.js` and its `raise`.

### Volume Village (31 December 2026)

After five pictures from the user first of all, then Mapillary (`data/references/volume`, with `used.txt`); reference only. `src/marks/volume.js`; its axes (`site(s, n)`: along the house, out over the yard) and the lamps are `src/volume-plan.js`.

- Coloured light at night: `src/floodlight.js` lays a thin skin over what a pen has drawn, its colour worked out once from a list of lamps, and adds it after dark. One draw, no shadows. Black timber stays black, and a bright red stays red. Lettering and pictures need to lie more than 1.2 cm in front of what is lit (more than 3.6 cm on the bridge), or the skin covers them.
- All of Ringgadebroen is red at night, after three night pictures from the user of 31 December 2026: arches, walls, the deck's edge, and the ground below; no amber any more. It is uneven on purpose: small pale lamps on the shoulders of the feet (`HOT`), dark towards the crowns and under the deck. The walls beside each pier are thick and spread at the top; thin steel rods hold the pavements. Posts are narrower than the arch they stand on, or the light on both lies in one plane and shows through. Cold streaks lie along the outer arches, and the masts above have warm lamps with a glow that is seen from afar. The deck's edge and roadway are drawn by `src/overpass.js`, so `ringgadebroen.js` lights sheets of its own just in front of them. What stands on the deck is left out (`below`), or the masts turn red. Where the floodlights stand is judged. With and without the light in turn, twice, three views by night on a busy computer: 33.2 to 55.3 and 35.4 to 58.0 ms, between 2 less and 3.6 more, within what two runs differ.
- A lamp in `extra.lamps` can have a strength and a colour as fourth and fifth value; the six real lights then shine in it.
- People at a landmark of the outer town: `extra.locals` from `src/yard.js`. They come and go with it (`gather`, `part` in `src/life.js`).
- `GRAVEL` in `src/marks/plan.js` is ground of gravel that the map lacks; run `npm run outer` after a change.
- Green containers are painted `smooth`: green metal is taken for old copper.
- Measured: the house's outline, trees, paths, the bicycle stand, the fence, where the restaurant lies. Judged from the pictures: heights, colours, containers, bar, stage, greenhouse, which lamp has which colour. By rule: tables, drums, masts, where the strings run, the house's far sides. The murals are our own drawings. The place changes from season to season, and there is no aerial photo of it here.
- **Steps fall 2 in 5** in `scripts/raise.mjs`. They fell 1 in 20 like streets, so the height of a bridge ran on down its steps and lifted the paths below: here all paths round the yard lay on ramps up to 7 m high. In the whole outer town 436 raised pieces became 368.
- The same place with and without the village and its people, in turn in one session, 1400 × 800, four views: 26.4 to 44.7 and 28.8 to 44.3 ms by day, 34.2 to 61.2 and 33.8 to 63.3 by night on a busy computer; 0 to 2.5 ms more. The crowd left when one flew away and was back on return.

### Cloth and small plants (31 December 2026)

- Bunting and the banners over Søndergade are real cloth: `src/cloth.js` is the sum (plain numbers, `npm test`), `src/pennants.js` hangs it. All flags share a few pieces, one set for each of eight directions a cord can run; only those within 130 m are worked out. A flag's upper edge follows its cord in the shader, so no gap can show. Judged: the cloth's weight and the wind between the houses. Flags on poles still use the older formula in `src/wind.js`.
- `potted` in `src/plants.js` makes plants for tubs and boxes from single leaves and flowers. The user rejected lumps with flat faces: do not use an icosahedron for a plant.
- Same day, 1400 × 800, before and after in turn on a busy computer: Søndergade 27.0 and 27.7 to 29.6 ms, Graven 22.9 and 24.1 to 24.6, the station 29.0 and 29.1 to 30.7. The flags alone about 1.5 ms in Søndergade. WebKit starts.
- Flying to three outer places and back gave more blocks than before (59,241 and 60,507). Settled the same day: they are tiles at the rim, none is there twice.

### The stairs in Filmbyen, and Sjette Frederiks Kro (30 December 2026)

- `src/filmhus.js` is the concrete house in Filmbyen (Kaospiloterne) with its terrace, two boxes of rusty steel and the stairs, after five pictures from the user. `src/filmhus-plan.js` holds its measures, read by the look, by build-data (heights, gravel, parked cars) and by whoever walks: three flights of 15 steps, the same `climb(u)` right across. Stairs and terrace are a ledge (`FILMSTAIRS`); cars stop at the base. Measured: outlines. Worked out from the pictures: heights, the front's windows. By rule: the other three sides, the furniture.
- The gravel car park before it: the user's pictures are older than the round car park, which stands on most of it on the aerial photo and in OpenStreetMap. So only the southern part is laid (`GRAVEL`), with the cars where the photo has them (`FILMCARS`). Its fence is by rule.
- Turbinehallen's gable to the harbour has five bays of glass that follow the roof's curve.
- The inn (`src/marks/kro.js`) was rebuilt the same day: the user found timbers across the windows and strips through the roof. Posts now have their places given beside the windows; do not space them evenly. The upper storey is only in the middle, and the roof sweeps down over a low end on either side.
- `pitch` in `src/marks/kit.js` puts eaves on hipped ends as well (`ends: [0, 0]` leaves them out). What sits below eaves must stay under the slope: at `o` metres out the roof is `o` times the slope lower.

### Navitas

`src/navitas-plan.js` holds the outlines and heights (used by build-data too, which cuts the house into parts), `src/navitas.js` the look. Two arms stand on columns; one can walk below the northern one. Measured: outlines, yards, roof glass, solar cells, ball courts. Judged from photos: heights, how far the ground floor reaches under the arms, which stretches are concrete or glass. After changing a height, run `npm run data`.

### House numbers and street names

- `w.plates` on a wall in `data/city.json`: [metres along the wall, text, 1 for a street name]. The numbers and streets are real (`data/osm-addr.json`, extended with the map: change its box in `scripts/fetch-osm.sh`). Which houses go without, the plate's colour and its exact spot are by rule.
- `hang()` in `src/buildings.js` looks for a free spot by the door or near the corner. `taken` lists what is in the way: windows, doors, ledges, awnings. New things on a facade that a plate must not cover belong there. If no spot is free, no plate.
- Streets without a house at the corner get a low sign on two legs: `props.names`, drawn by `src/plates.js`. Hand-made houses in the west and the museum have none.
- All lettering is on one sheet (`lettering` in `src/parts.js`), which grows with its contents. Keys: `#70` a number, `@Anholtsgade` a street, otherwise a shop's name. The last value of a `LETTERS` quad: 0 black letters, 0.7 light ones, 1 light and lit at night.

## How the game loads

Several workers build the town at once, and the page only puts the pieces together. December 2026, 10 cores: first picture after about 3 seconds instead of 9.

- `src/crew.js` hires the workers and settles who does what; `src/build-jobs.js` is the worker, and `src/build.js` only its door (see Safari below). Jobs: `surfaces`, `goods` (shop windows), `cars`, `people`, `ground` (one tile of 512 m at a time), `distant`, `house` (one tile of 110 m, nearest first), `spill` (light on the ground at night, `src/spill.js`). One worker, `land`, stays for the houses and light that come later; the others end after the start.
- Each such part is two functions: one that works it out as plain arrays (`layGround`, `builder`, `bakePeople`, `makeCars`, `paintSurfaces`, `cutGoods`, `drawSpill`), and one on the page that makes it something to draw. Code that runs in a worker has no page: use `OffscreenCanvas`, never `document`.
- The hand-made places run on the page first, because they change ordinary houses. `trace()` in `src/buildings.js` is a number that shows whether a house was changed, and only those are sent to the workers. A new kind of change that `trace` does not see would be lost: add it there.
- The game starts when the houses within `NEAR` metres (main.js) stand. The rest goes through `arrive()`, a few milliseconds per picture. Do not assume that all houses, people or `SHOPS` exist at the start: wait for `everyHouse`, or look them up when needed (`alive.shops()`, `audio.hearShops()`). Until somebody has arrived, `nobody()` in `src/people.js` stands in and nothing is drawn.
- Every tile of houses must come out the same whatever the order. What depends on other houses is settled beforehand for all of them (`chimneys`).
- Poses, shop windows and the light from lamps have no copy in ordinary memory. When the browser loses the graphics card and gets it back, `again` in `src/crew.js` has a worker make them once more (the paving and brick of `src/textures.js` too), `store.again` brings the shapes back, `maps.fill` the maps, and main.js the reflections. A new large texture that lets go of its data belongs there too. To test: `WEBGL_lose_context`.
- Shaders and pictures go to the graphics card while the page waits for the workers. Left to the first picture they stop the game for a second or two. Whatever joins later goes through `post.warm()`.
- `Edges` in `src/mesh.js` finds shared edges by number. Do not go back to text keys in a `Map`: that doubled the time for the ground.
- Every job given to a worker ends exactly once, with a result or an error (`todo` in `src/crew.js`). A worker that dies is replaced; what it was busy with is tried once more and then given up: a house keeps its plain stand-in (state 3) until one comes back, a person is left out, and only the start itself can fail for good. A new kind of job needs a line in `giveUp`, and in `hear` if it answers in pieces.
- `nave.cancel()` (`src/inside.js`) belongs in everything that moves the player elsewhere, or a room that finishes loading pulls them back.
- After a change here, check that the town is the same: hash the buffers of all meshes before and after. Traffic, people, birds and loose leaves differ from run to run.
- Time it with `performance.getEntriesByName('ready')`, and time the first pictures too. A pane in the background gets one picture a second, which looks like a stutter but is not.

## Only what is near exists

Built 27 December 2026, so that the map can grow and phones can carry it. Distances are `SPAN` in main.js, shorter on phones.

- Houses: `src/homes.js` has a worker make a tile of 110 m when it comes within `homes` metres and throws it away 80 m further out. So never look for a house's mesh: it may not be there.
- Further away stand the plain ones of `src/distant.js`: walls with drawn windows and roofs in the average colour (`TONE`), and plain ground. Hand-made houses get a stand-in as well. What reaches higher than 45 m is always kept whole, for the skyline.
- `src/store.js` keeps all large shapes packed (gzip) and lets go of the plain numbers once the graphics card has them; beyond `far` the card lets go too. **`geometry.attributes.position.array` is therefore often empty.** Borrow it: `await store.lend(meshes, () => …)`. A shape that is away has `layers.mask` 0, not `visible` false. A new group of large shapes goes through `keep()` in main.js.
- `src/townmaps.js` is a square of K × K blocks of 256 m round the player with walls, heights, daylight and light at night. It wraps round, so only blocks that come in are drawn. In a shader ask `wIn(p)` before reading `wField`, `wTown` or `uSpill`, and give the same answer outside as inside, or a line shows in the water.
- Shapes have their own zero point (`Pen(o)`, `mesh.position`), so corners stay exact however far the town reaches. In a shader use `vWp`, never `position` as a place in the town.
- After a jump of more than 150 m the nearest shapes come first (about 0.1 s) and the last picture stays until the ground is there.
- `workshop.finish` empties the pen, and `team.take(job)` hands a result over once: do not keep either.
- The start still reads all 36 tiles of the inner town, because hand-made places, traffic and props want all of it. The outer town does not (`src/wards.js`). Phones still get unpacked textures.
- Development scripts call `settle(x, y)` in `scripts/settle.js`, which goes there and waits until all is in. `zfight`, `tour-check`, `look` and `compare` do it themselves and are all asynchronous now.
- Measured on 27 December 2026, old and new in turn. Graphics memory after the start, 1400 × 800: 1551 MB, then 1085; phone settings 841, then 401. (Earlier figures left out the daylight map, 150 MB, which `gpu-mem.js` did not count.) Buffers held in ordinary memory: 1153 MB, then about 320; phone 1002, then 218. Time per picture in the street the same, from the air 60 against 72 ms on a busy computer. Flying across the town at 50 m/s: median 16.5 against 22 ms, slowest hundredth 33 to 36 against 45. Start 3.8 against 4.4 s. None of it tried on a real phone.

## The loading page

Built 1 January 2027; the user chose the colours (13F of nineteen and more proposals) and the name "Aarhus – Core Model". It is all in `index.html`: a street map, sage on green, drawn in a small script before anything else is fetched, with the text over it.

- The user wants: plain capitals, both rows of the name equally wide (`title` measures them), an outline **and** a soft shadow behind the text, the map running on below the text, paper texture, and at most 0.5 s more loading.
- `MAP` is from OpenStreetMap, thinned out by hand-made scripts that are not kept; the scale and the signs are explained beside it. Paper is worked out in about 12 ms (`paper`).
- The page is busy while it loads, so only `#art .move` moves, by transform. Not on phones or with reduced motion. Map and paper are removed when the game shows.
- The outline on ordinary text needs Chrome 123 or Safari 17.5 (`@supports`); older ones get the shadow only.
- The ending of the Tour has the same two rows (`title` in `src/ending.js`, real text, since the film script reads its letters). The radio and the README still say "Aarhus Core": the user has not asked for that to change.
- Same day, 1440 × 860, finished build, old and new page in turn, seven loads each: 4.74 and 4.89 s on average, medians 4.81 and 4.73. 9 KB more, gzipped.

## The figures on the start screen

`scripts/figures.mjs` counts buildings (20 m² or more), area, landmarks, rooms and megabytes in the finished town and writes `src/figures.json`; `vite.config.js` puts them into `index.html`, so they show before anything is fetched. `npm run data` and `npm run outer` run it, and `npm test` fails when they no longer hold. Cars and people are an estimate, shown at the end of the Tour only: as many as there would be if every street were as full at once as those round the player (`LIFE`, `living`), plus parked cars, those who sit and the crowd on the stadium. `src/figure-text.js` rounds them down. A landmark built by hand in the inner town needs its name in `BY_HAND` there. The code counts as 3 MB in the total (2.9 measured).

## When loading fails

- `window.LOG` (a small script in `index.html`, so that it works before anything else is fetched) writes to `localStorage` which step the start has reached, errors, memory, graphics card and place. If the page dies, the next start shows it with a text to copy; an error the page survives shows at once. Records live under `aarhus-run-…`; a Web Lock tells a dead page from one open in another tab.
- Call `LOG.step('…')` at a new stage of the start, `LOG.fail(…)` for what cannot be recovered. `lastFailure` in a bug report's `state.json` is the same record.
- To test: stop the tab's process, or `Page.crash` through the developer protocol; a normal reload is no failure.

## Graphics memory

- `scripts/gpu-mem.js` adds up what the game asks of the graphics card. On 27 December 2026, window 1024 × 768: 2.30 GB on Standard before this work, 1.42 with packed textures, 1.23 with packed shapes as well (textures 0.48, shapes 0.48, screen buffers and shadows 0.26).
- `src/lean.js`: "Fine textures" (`S.fine`) is off on Low and on phones. Then surfaces, windows and doors, shop goods, people, cars and large signs are made at half size, a quarter of the memory. It is settled once at the start, so a change needs a reload; the panel says so.
- Low (`PRESETS` in `src/look.js`), reworked 28 December 2026 for slow Windows cards: no shadows, ambient occlusion, bloom, temporal AA or rooms behind the windows; `lean.on` also gives plainer surfaces (`LIGHT_SURFACES` in `src/mesh.js`), things and haze at a shorter distance, and one lamp at night. `autoScale` changes the resolution between 1 and 0.5 (`resolution`), during the Tour only between clips. `?quality=low` starts there. Phones get the same preset.
- Without rooms (`NO_ROOMS` in `src/mesh.js`'s material, `uRooms` elsewhere) a pane shows a plain warm light at night (`pane` in `src/rooms.js`), brighter towards the ceiling. Before that shops were black after dark. It is by rule.
- `prepare` in main.js sends shaders to the driver while the rest of the town is still being built; `finishCompilation` waits for all of them. `src/loading.js` counts them for the start screen.
- On 28 December 2026, 1400 × 800 on a Mac, before and after that rework, in turn, twice, six places: Standard 19 to 43 ms per picture and 19 to 41, Low 12 to 23 and 8 to 12. Low with the old settings in the new code: 10 to 17, so a good half comes from the shorter view and the plainer surfaces. Start 3.7 and 3.8 s on Standard, 3.9 and 4.2 on Low, less than two runs differ; the longest stop while loading 1.0 and 0.3 s, 0.9 and 0.5. Not measured on Windows here.
- The map of the outer town was drawn in one go just after the start and stopped the game for 0.3 to 0.4 s; now a tile at a time (`widen` in `src/map.js`). The longest wait between two pictures in the first 10 s on Standard: up to 0.43 s before, 0.1 after.
- `src/squeeze.js` packs the large textures ("Compressed", `S.packed`) to a quarter on the graphics card itself, a strip of about 2 million pixels for each picture, after the start (`pack` in main.js). `loose()` finds what is still unpacked, so call `pack()` after adding a group with large pictures. Until a texture is done, the plain one is used.
- A packed texture must not be written to again. `uNorm` and `uMask` keep only red and green: work out the third part of a normal, as `src/mesh.js` does.
- The formats are those of computers (BC7, BC5). Most phones lack them, and there `pack` does nothing; ETC2 or ASTC would need encoders of their own. The older BC1 and BC3 made dark walls green and plaster blotchy.
- `renderer.resetState()` forgets the depth clear value with a reversed depth buffer: set it again, or nothing is drawn. After a lost graphics card, formats and shaders must be fetched again (`enable`).
- To compare: `scripts/squeeze-check.js`. On 27 December 2026 at five places: 12.6 to 18.4 ms per picture before, 12.6 to 19.1 after; about 300 pictures of packing, 19.5 ms against 19.1 in the same place, the slowest 31.
- The light map of the ground at night (`fine` in `src/spill.js`) has one pixel per metre instead of two everywhere.
- Never halve the packed poses (`tP` in `src/people.js`): they are numbers, not a picture. The lettering sheet is left whole so that house numbers stay readable. The insides of buildings are not halved either.
- Shaders must not assume a texture's size: ask `textureSize`, as `src/rooms.js` does.
- Shapes: the `Pen` works with 40 bytes a corner, and `squash` in `src/mesh.js` makes 28 of them when the shape is finished; `UNPACK` there is the way back in the shader. A new value for each corner belongs in both, and in `scripts/zfight.js`, which reads them. The place stays exact, because faces lie half a millimetre apart: do not round it.
- Texture coordinates are moved by whole repeats (12 m) to fit in 16 bits, so rain streaks and moss, which do not repeat, fall differently than before. A shape with one piece longer than 108 m keeps exact ones (2.5 of 18.4 million corners).
- A tile made by `tilesOf` has its own corners, so it goes to the graphics card only once it has been seen. Nothing is taken off the card again: the whole town's shapes would be about 0.6 GB instead of 0.83.
- On 27 December 2026, both versions built and measured in turn, twice, at six places: 9.8 to 27.1 ms per picture before, 9.9 to 28.1 after, no difference beyond what two runs of one version show; loading the same.
- Emulated phone, without packed textures: shapes 0.43 GB before, 0.30 after. Not tried on a real one. What is left there is mostly textures.

### Safari

- Until 29 December 2026 the published game could not start in Safari at all, so on no iPad or iPhone ("Cannot destructure property 'many'"). The packer puts what a worker's first file shares with later ones into that first file, and the later ones import it back; Safari then runs the first file again and the worker forgets the map. The dev server and Chrome do not show it. So a worker's first file must be imported by nobody: `doors` in `vite.config.js` stops the build if one is.
- To test: `swiftc -O scripts/webkit.swift -o <somewhere>/wk`, build with `BASE=/`, serve that folder, `wk <address> 25 picture.png`. It opens the page in the Mac's own WebKit with five touch points, as an iPad would, prints the memory of its two processes and any errors, and takes a picture. Only when the user asks for it (their wish, 31 December 2026).
- At levels 1 and 2 one worker does the paving, shop windows, cars and people in turn. Until 30 December 2026 the plain houses (`distant`) stood last in that queue, so "Preparing distant buildings" really waited for the cars and people. Now the page works those houses out itself (about 0.1 s) and the people come after the first houses (`later` in `src/crew.js`). `mesh` in `src/cars.js` skips blocks far from the surface. WebKit at iPad size, before and after in turn, twice: that step 5.8 and 6.3 s, then 0.2 and 0.1; playing after 8.8 and 9.2 s, then 4.8 and 4.8. Highest memory in five runs each: 2.8 to 3.2 GB, then 2.6 to 3.1. A worker of its own for the cars gave 3.5 s but up to 3.9 GB: do not.
- Memory there on a Mac with 16 GB, iPad size, level 2: page and graphics together at most 2.6 to 2.9 GB during the start, 1.9 to 2.1 some time after. What an iPad allows is not known.

### Phones and tablets (27 December 2026)

The user's Android phone (4 GB, Adreno 650) and iPad were stopped by the browser, the phone 25 s after the start. The memory was cut after that. **Whether it is enough is not known: it was only measured with an emulated phone on a Mac.**

- `small()` in `src/touch.js` says what counts as a phone or tablet. An iPad calls itself a Mac, so it is told by its touch points; before that, large iPads got a computer's settings.
- `LEVELS` in main.js: 0 for those that report 8 GB or more, 1 for all others (iPhones and iPads report nothing), 2 where the game was stopped without a reason. `lighter()` in `src/lean.js` remembers it for two weeks in `aarhus-light`. Levels 1 and 2 have textures at a quarter of the width (`lean.k` 4), one worker fewer and somewhat lower resolution; level 2 has no physics. The failure report tells the level (counted from 1).
- Drawn canvases are given back once the graphics card has them: use `sheet()` or `once()` in `src/lean.js` for a new one, and `free()` for large arrays. `redraw()` and `repaint()` make them again after a lost graphics card. An iPhone refuses a canvas of more than 16.7 million pixels.
- The last worker (`land` in `src/crew.js`) goes home after 8 idle seconds and is hired anew for the next house.
- `put()` in `src/props.js` makes things that never move: three.js does not work out their places again. The fleets in `src/life.js` send only the cars that are drawn (559 KB a picture before, 125 after).
- Page and graphics process together on the emulated phone: about 3.4 GB in steady play before; after a clean-up of memory 2.4 at level 0 and 1.75 at levels 1 and 2. Highest during the start: about 3.7 before, 3.2 at level 0, 2.8 at level 1. These are Chrome on a Mac; a phone's own figures differ.
- Time per picture, old and new in turn, twice, three places: computer 24.4 to 28.6 ms, then 23.7 to 28.2; phone settings at level 0 12.6 to 13.5, then 11.0 to 11.9.

## Aerial photos

- **What:** GeoDanmark spring orthophoto (`orto_foraar`), 12.5 cm per pixel. In `data/orto` as `orto_<east>_<north>.jpg`: squares of 300 m, 2400 pixels wide, named after the lower-left corner in EPSG:25832. `data/orto/orto.json` describes them.
- **Have:** 55 of 91 tiles. Missing: most of Trøjborg and the shore, western Godsbanen, the outer harbour (`--list`).
- **Get more:** `python3 scripts/fetch-orto.py --list` shows which tiles touch the map and are missing, without using the key. Without `--list` it downloads them; `--east 575600` limits it to tiles from there on. It needs `DATAFORDELER_KEY` in `.env.local`, a personal key from datafordeler.dk.
- **Service:** `https://wms.datafordeler.dk/GeoDanmarkOrto/orto_foraar/1.0.0/WMS`, WMS 1.3.0, layer `orto_foraar`.

Pictures from chosen places, side by side: `scripts/look.js` (`await look([[x, y, height, to x, to y, to height, 'name']])`).

Comparing game and photo from above, in the browser console on the dev server:

```js
const c = await import('/scripts/compare.js');
await c.show(1250, 1160, 130);  // centre x, y and width in local metres; labels along the edges are local metres
c.hide();
```

Reading a photo:

- Tall buildings lean away from the middle of the picture, so a roof can lie many metres from its foot. Trust the foot for positions.
- Shadows are deep and blue. Paving in shadow looks like water.
- Look for: road markings, surface types, car parks, crossings, trees, and what is on the roofs.
- It is a moment in time. Aarhus Ø was partly a building site; cranes, huts and gravel are not to be modelled.
- Before comparing on the hills, hover there above 22 m and run about 16 ticks, or the far tiles are not drawn (`hideFar`).
- `scripts/read-photo.js` reads paving (`courts`) and shrubs (`shrubs`) as well as roof colours (into `scripts/roofs.json`: r red, y yellow, c copper, or a grey tone) and tree crowns over grass (into `scripts/crowns.json`) north of the old town. A crown is one tree per 7.5 m, not a counted trunk. Entries from the old town in `roofs.json` win.
- `scripts/roof-kinds.js` sorts flat roofs by colour, as a first guess. It takes dark felt for solar panels, so check by eye before adding to `src/roofkinds.js`.

Corrected from the photos in Øgaderne and the university: roof colours, trees, car parks (asphalt with bays), the brown bed of the tram along Nørrebrogade (`SOIL` in `src/tram.js`) and the brook (a bare ditch, no stones). Also the paved courtyards (`court`, from `scripts/courts.json`; the large one east of the grass theatre is drawn by hand because half of it lies in shade) and the shrubs in the gardens (`scripts/shrubs.json`, rough growth on the photo, thinned). Garden sheds are placed by rule: from above they cannot be told from terraces and tables.

Corrected from the photos on Aarhus Ø so far: car parks and the ferry terminal yard, the striped island at the end of Bernhardt Jensens Boulevard, the ground around Lighthouse and on the small quay, planted and solar roofs, the red brick strip along the boulevard's canal, the marina with its eight jetties, the pontoons and rafts in Bassin 7, and roof terraces on Nicolinehus, Z-huset, AARhus and the Lighthouse wings. Positions of jetties, pontoons and terraces are measured; the boats, floors and furniture are made up by rule. The rafts' huts are a guess: from above they are only white squares. Hotelkarreen, Teaterkarreen and Thitshus have terraces sunk into the roof, and Z-huset has a low link between two arms: `scripts/sunk.mjs` cuts these houses into pieces (id, id × 100 + 1, …, all with `whole` = the id in OpenStreetMap). Their outlines are measured, their depths judged or guessed. Kampanilen's lower roof slopes; the grey marks on it are roof windows, not furniture. Not done: the boats on the far side of the marina, which lies outside the map.

## Other sources

| Source | Gives | Note |
|---|---|---|
| Aarhus Kommune 3D-bymodel, dataset `7812d708-0e52-41a8-8627-536a01fc2480` on admin.opendata.dk | Heights and roof shapes | The 2006 DWG is CC0 and used. The 2021 edition needs a login. |
| The same, 2023 mesh | Detailed photo mesh, tiles `5km_6220_570` and `5km_6220_575`, 5 and 2 GB | Manual download with a captcha, so the user must do it. |
| tiles.mapterhorn.com | Terrain | CC BY 4.0 |
| Panoramax | Street photos | CC BY-SA, few streets. About 40 facade colours in `scripts/facades.json` were read from them; no picture is shipped. |
| Wikimedia Commons | Photos of the houses in Den Gamle By | Reference only. File names are in OpenStreetMap (`wikimedia_commons`). |

## Wind, wear and street life

- One wind for everything: `src/wind.js` sets `wWind` (direction, strength) and `wBlow` in `src/weather.js`. In a shader use `WIND` and `gust(xz)`, in JS `gustAt(x, z)`. Cloth in a `Pen` moves at the corners marked with `pen.loose()`; other meshes use `flutter()`.
- `src/skyline.js` holds the small things on roofs and the chimney smoke; `onTop()` in `src/buildings.js` decides where they go.
- `src/repairs.js` places patches, trenches, sunken setts, skid marks and holes, and since 30 December 2026 the wear of the traffic (`wear`): two polished tracks and a greasy stripe along each lane of asphalt streets from 5 m, fading out before junctions. It lies below the other repairs and is not felt. By rule, and in the inner town only. It returns `dent` and `hit`, which the car's springs (`feel` in main.js) and the sound use, so what you see is also what you feel.
- `src/wet.js` is the spray and the lamps' streaks on wet asphalt. A streak is a rough mirror worked out for each point of the road (lamp, eye, slope of the surface), not a drawn stripe: narrow, no hard ends, short in a puddle, never brighter than the lamp. `reach` stops it where another car stands in the way of the light. On raised streets it follows the roadway and ends at the edge (`roadUnder`, `deckAhead`); until 31 December 2026 it was worked out from the ground below, so no traffic on Ringgadebroen and the outer town's other bridges mirrored its lamps. Before 29 December 2026 they were broad stripes that added up to one red field behind a queue. Judged: how rough the asphalt is. The spray is fine drops flung from the tyres and a thin haze close to the road, barely seen on purpose: denser clouds behind each wheel looked like exhaust (27 December 2026). Drops and wipers are in the last pass of `src/look.js` (`post.screen`), only in the windscreen view.
- A car's lights are told by adding 8 to its instance colour: red for braking, green for the left blinker, blue for the right one (`kTold` in `src/cars.js`). Nothing else may set a colour above 4.
- Blinkers: `turning` in `src/life.js` looks along the planned way (`a.route`) and signals 30 m before a real junction where the car will turn more than about 35°, until it has come round. A curve in one road is no turn. Of about 370 signals in five places, 289 were followed by a turn that way, 22 by one the other way (two turns close together), the rest by a slighter bend. Buses signal as well; the player's car does not.
- Steering (`bend`, `follow`, `bends` in `src/life.js`): the front axle follows the middle of the street averaged over 8 m to either side (12 for a bus) and moved over to the lane; the rear axle is drawn after it. So nothing slides, and the rear cuts the corner as on a real car. `a.s` is still the place along the piece of street, `a.back` the pieces behind. Never move a car by pulling `a.x` and `a.y` towards a point. Speed in a bend is at most 2.3 m/s² sideways (1.4 for a bus), with braking before it. Anything that jumps along the way, such as the lane's offset (`a.w`), must be changed gradually, or the car twitches.
- `onwards` picks the way: never into a dead end (`isDead`), round a hairpin or back within 25 m. Parked cars within 10 m of a junction or inside each other are left out (`room`); the map still holds them.
- The body of a car is shaped on a grid (`mesh` in `src/cars.js`), with more than one cell of air round it. With less, the coarse far models lose whole sides, as they did until 25 December 2026.
- Wheels of a fleet turn and steer in the shader (`hub` and `drive` in `wheelMaterial`).
- Parked cars narrow the street: `free` on each piece of road says, every 2 m, how far left and right one can drive; `berth` picks a car's place in that and `gap` a bike's. A parked car that would leave less than 2.3 m (one-way) or 4.1 m (both ways) is left out when the game starts, 2351 of 2954 stay (`alive.parkedCars`). Cars and buses are seen as circles along their length (`LONG`, `SHORT`), never as one point.
- A car and a bike that wait for each other: after 2 s the bike slips past. A bike also rides past a standing queue.
- Bikes steer like the cars (`type: 'bike'` in `bend`, `drive`, `follow`; `outer` is how far from the middle they keep), plan 32 m ahead and slow down for bends. `mounted` in `src/life.js` draws bike and rider as one: lean from speed and bend, wheels turned by the distance ridden, no pedalling while braking. Parking is one arc to the spot. The moving parts are in the shader (`riddenMaterial` and the attribute `part` in `src/props.js`); parked bikes have none. The rider's feet follow the cranks: both come from `a.ph`.
- Who waits on a bike puts the left foot down (1 January 2027): `POSE.foot` in `src/people.js`, four baked steps from pedal to ground, with the pedals at `REST`; `a.foot` in `src/life.js` says how far.
- On 25 December 2026, 60 s at three places before and after: the rear wheel's sideways slip while turning, worst tenth, 97 to 118°, then 0 to 2°; while parking about 50°, then 2°. About 0.1 ms more per step.
- On 25 December 2026, 45 s at six places before and after: driving through parked cars 2,100 times, then 15; through moving ones 267, then 89. The price: cars stand still (red lights not counted) 5.5 % of the time instead of 3 %.
- Nobody may appear at once. Who is put down gets `a.age = 0` and `gone` (1 to 0 in 1.3 s), which `src/fade.js` draws grain by grain for people, cars and wheels. Those who sit or stand fade with the distance.
- The six real lights at night (`lamps` in main.js) never jump while they shine: fade out, move, fade in.
- Steering on 25 December 2026, 60 s at eight places before and after: rear wheels sliding sideways 23 to 53° in the worst tenth of the turning time, then about 1°; fastest turning 180 to 226°/s, then about 45; cars overlapping 41 times, then 12; the time per picture was the same.
- Lamps: OpenStreetMap often marks a lamp as a point on the street's own line. Such a lamp hangs over the street (`strung` in build-data): on a wire between two houses, or from a mast at the kerb (last value of `props.wires`: 1 first end, 2 second end is a mast). A lamp post must never stand in the roadway.
- `src/life.js`: `pause` (windows, chats), `kerbside` (waiting for cars), `person` (umbrella or not), `stops` (delivery vans; their places are chosen by rule, not known from the real city). `src/birds.js` has the pigeons and gulls.
- Nobody may stand like a statue. `idle` in `src/people.js` plays short loops for everyone who stands (`ROLES`: each of the eight bodies has its own idle, talk, phone or music, and seated talk) and blends between them with the attribute `aNext` (frame, weight). Moods: `chat` (one speaks, the other listens; `mate`), `solo` (phone, music), or nothing. Who sits alone moves slowly between five baked poses (`SIT`). `pairUp` finds those who sit or stand facing each other. People under an umbrella keep the `hold` pose. A new crowd needs `aNext` as well (see `src/guests.js`), and must be in `post.out.things`, or the movement is blurred.
- The loops are Mixamo clips (Adobe), which the user supplied on 27 December 2026. `scripts/extract-poses.mjs` reads the .fbx files in `data/mixamo` (names in `CLIPS`), finds where a loop closes best, and writes only the turns of 19 bones to `public/people/poses.bin` (43 KB). Never commit or ship the .fbx files. "Pacing And Talking On A Phone" is not used, since it never stands still. `bake` puts the turns on the Rocketbox bones relative to a pose with the arms straight out; seated ones keep hips and legs of the Rocketbox clip, so that chairs fit. Raised chins are toned down, and "Sad Idle" belongs to one body and is rare. Each frame costs about 49 KB of graphics memory for each body: 8 bytes a point (place in 16 bits per axis, direction of the surface in the fourth), about 50 MB for all.
- To judge poses: `scripts/pose-look.js`, all eight in a row.
- The clips stand with the back bent backwards, and the women's own rest pose adds some 9 cm: the neck was 10 to 23 cm behind the ankles in idle, talk and phone. Since 1 January 2027 `stand` in `src/people.js` gives each standing loop one fixed turn for legs and back, so that hips and neck stand over the feet, as in the walk. Loops that lean forward (`secret`, `yell`, `sad`) are left alone. `joints` of each body in `dev.alive.cast` has the places to measure it by.
- People behind windows are drawn live: `src/windowfolk.js` draws 19 of them (five walking, eight standing, six at a table) onto one sheet for every picture, and all windows read it (`folk` and `passer` in `src/rooms.js`; `FOLK` has its measures). Films of 10 to 16 still pictures a loop were tried first and looked jerky (27 December 2026). One kind of walker is in step everywhere, so `passer` lets each set out where that step falls; that keeps the feet planted. They come and go through a doorway in each side wall (`door` in `room`), and places wider than 1.55 m are fitted between the walls, so that nobody walks through one or is cut in half; the picture on the right wall runs the other way, or its lettering is mirrored (29 December 2026). Not drawn from more than 80 m up. The older still pictures in the atlas show until `uFolk` is 1. 0.2 ms a picture, 17 MB.
- The facades use all 16 textures a shader may have. For a new one, join two others first, as `joinMaps` in `src/weather.js` does: `wField` holds the distance to walls (red) and the height of roofs one can stand under (green).
- Where patches, vans, birds and chimney pots are is made up by rule. Do not present it as real.

## Things that give way: physics

- Rapier (`@dimforge/rapier3d`, Apache-2.0) runs in a worker, `src/physics-work.js`; `src/physics.js` is the page's side. It is fetched when all houses and people stand (about 1.2 MB gzipped), and only things within about 40 m of the player exist in it. "Things fall over" in the panel (`S.physics`) turns it off. The Tour, flying and the rooms run without it.
- `MOVABLE` in `src/movable.js` lists everything loose: furniture, benches, bins, small signs, bus stop poles, bollards, low street-name signs, parked bikes and parked cars. They are drawn with the rest of the town until hit; then `physics.js` takes them out and draws them itself. A new kind needs a shape in `src/movable-shapes.js` and `movable(…)` or an item with `own: { pose, back }`. Posts and trees bend or break: see below. Tubs in the ground stay firm.
- What nobody has touched is a fixed body and becomes loose only when the player or something moving is about to touch it (`rouse`). Do not make it loose from the start: things overlap in the map and push each other away. `firm` means only a car moves it.
- Traffic, cyclists and people on foot are handed over by `strike` in `src/life.js` a moment before the blow (`collide`), and taken back by `resume`. Who falls goes limp (below), lies 2.4 s, gets up and walks on. A locked bike's owner beside it counts as a person too. No blood.
- Limp bodies: `src/limp-plan.js` is the body, eleven parts and their joints; `limp()` in the worker hangs them together (knees and elbows bend one way only), `src/limp.js` draws them and lets them get up by way of a crouch. The figures have no bones on the page: the shader bends the baked pose somebody was hit in, so nothing jumps. `bake` in `src/people.js` stores the joints of every pose and, for each point, its two parts (`limb`). At most 24 at once.
- Once somebody gets up their body leaves the physics (`o.off`), and they can be hit again when they stand. Take waiting messages back with `leave()`: a body added after it was dropped stays in the worker for good and stops it later.
- People jump aside (`dodge` in `src/life.js`): they see a car on its way to them within 11 m, need 0.1 to 0.45 s, and about one in eight never looks up. By rule.
- On 27 December 2026, eight people thrown at once: the worker 1 ms, at most 1.6; no measurable difference per picture.
- A shoved car stands with its warning lights on, then drives on if it is upright and still near its lane; otherwise it stays until nobody sees it.
- If a step fails or no answer comes for 5 s, `fault` in `src/physics.js` puts everything back and starts a new worker, three times at most.
- At most 180 loose pieces, 90 on phones; the furthest and unseen are tidied up first. Everything goes back once one is away and it is out of sight.
- On 27 December 2026, window 1400 × 800: in steady driving the page's side takes about 0.005 ms a picture; in a pile-up of 27 to 31 loose pieces 0.5 to 1.1 ms more per picture than without, and up to 2.3 ms in the worker (4.6 on a busy computer). Turning it off and on again costs far more for a moment, so do not measure that way.
- Cars meet railings (`STOP`) and whoever pushes them (`SHOVE`) as shapes too tall to climb, and are never flung upward. What leans on a car that may drive off must not fall asleep (`leans`), or it hangs in the air afterwards. In `world.block` a level of 0 means below the bridge, undefined means not given: `lift` takes 0 for the bridge.
- Bicycle racks (29 December 2026, after the user drove straight through them): each hoop is a thing that yields, like a lamp post (`rack` in `src/crash.js`), with two legs in `world.block`. It bends at walking pace, breaks from about 12 km/h and leaves two stumps. `RACK` marks its legs so that the physics does not send them out: the parked bikes stand between them and would be pushed away.
- Judged, not measured: all weights, how easily things tip, which poles are firm.

### Posts, trees and hard blows

- `src/crash.js` is the arithmetic, without three.js, so it is tested in node; `src/posts.js` bends and breaks what is hit and hands the broken part to the physics. Without the physics the post still bends and falls.
- Limits (judged, for a car of ordinary weight): a street lamp bends about 23° at 20 km/h and breaks at 35 to 40; a traffic light at 31 to 35; a tree of 6 m at about 50, 10 m at 80 to 90, 12 m at about 110. Trunks thicker than 0.36 m hold.
- What breaks takes only part of the speed: at 120 km/h through a lamp the car goes on at about 99. A blow beside the middle turns the car and throws it aside. Walls work the same way: at a slant one glances off.
- Top speed is 120 km/h. The car is never flung upward.

### The player's car

- `src/tyres.js`, plain functions without three.js, so it can be tested in node. Two axles with limited grip; braking, pulling and cornering share it. No anti-lock brakes, but for the first 1.4 to 1.9 s of full pressure the wheels are held just short of locking (`footing`), so that one can brake and steer; whoever stays on the pedal locks them. The user found that braking and steering together did not work without it. Weight moves forward when braking, so braking hard in a bend brings the tail round. `HOLD` is grip by paving, dry and wet.
- The steering is limited to what the tyres hold, and helps to catch a slide. In a corner they hold about twice what real ones do (`corner`), because the user found a real car's turning too slow (27 December 2026). It fades as the brakes go on.
- On level ground the car never rolls over, as in reality. It takes a kerb hit sideways (tips from about 7.5 m/s, below that it hops) or a very hard blow from the side. Then it is a body rolling from corner to corner (`tumble`), slides to rest, and is put on its wheels after about 2 s.
- In node, full brakes from 50 km/h, the pedal's own travel included: 11 m on dry asphalt, 14 on wet; from 80: 26 and 36. Until 1 January 2027 it was 13 and 18, 32 and 44, which the user found too slow. A modern car at 9.5 and 7.5 m/s² (judged from ordinary road tests, not measured here) needs 12 and 14, 28 and 35. Of what the tyres hold lengthwise (`bite`) only `FEEL` counts against steering, so one can still do both: 45° and 41° in the first second. The numbers are those of an ordinary estate car, not of one model.
- Reversing pulls three times as hard as a real car, because the user found it too slow (`reverse`): the tyres carry the first part, `boost` is added past them. It levels off near 8 m/s.
- Skid marks: one draw, 700 strips, oldest first out.

### Headlights and wipers

Redone 28 December 2026, since the user saw a single beam and poor wipers from the driver's seat.

- `src/headlamps.js`: three.js still has one spot light for the player's car, but its function is exchanged for one that adds up two dipped beams, 1.28 m apart, with a dark edge that rises to the right. `distance` and `decay` carry how much the left and the right lamp give, so a broken one goes out on its own side. No other spot light may be added to the town, or it would look like a car.
- The wipers are drawn in the last pass (`blade` in `src/look.js`): arm, joint and rubber, softer the faster they go, both pivots at the left as on a car with its wheel on the left; `film` is the water they leave behind. Their rhythm (`WT`) is also in `src/sound.js`.
- By rule: the beams' shape and strength, the wipers' size.
- On 28 December 2026, 1400 × 800, last commit and this in turn: Sankt Clemens Bro 18.6 to 18.9 and 20.0 ms, Havnegade 20.3 and 20.4; from the seat by night in the rain 16.5 to 19.8 and 17.1 to 20.1.

### Taking another car

Built 27 December 2026. On foot, `E` takes the car one stands beside: parked, a delivery van, a bus at the station, or one in the traffic that stands still. If one's own is nearer, or none is within 2.4 m, one gets into one's own. One that moves must stop first (below 0.5 m/s).

- `src/rides.js` is the table of types (`ride`); `m.ride` goes with the player's car, and `tyres.js`, `crash.js`, main.js, `physics.js` and `foot.js` read size and weight from it. Without one they use `PLAIN`, the hatchback the user tuned: `ride('hatch')` must stay the same (`npm test`).
- `wear` in main.js puts on another body, `swap` does the exchange, `take` and `leave` in `src/life.js` are the two halves. Whatever knows of parked cars must let go of one: `drop` in main.js (physics, grids, `world.block`, alarm). `taken` remembers where one was taken, so its tile does not bring it back.
- The car left behind is an ordinary parked one from then on, with colour, dents (`pass` in `src/dents.js`) and bus sign. At most eight of a type; then the oldest is gone. Not kept over a reload. `repair` (R, or going to a place) mends only the car one is in.
- A driver who loses their car is one of the walkers furthest away, put at the door; they walk to the nearest pavement. No passengers.
- Traffic round cars left in the street: `heed` in `src/life.js` lists them (`agents.around`, also shoved ones) and narrows `free` beside them, `skirt` steers: over in time, on the other side only when nobody comes, back a little first when there is no room to swing out, and the higher number gives way nose to nose. Where there is no way past, it waits; out of sight it is gone after 15 s. Work out where a thing lies along a car's way (`ahead30`), never from its heading: that failed in every bend. With nothing left behind it costs nothing.
- Ambulance, police car and fire engines: `Q`, siren and blue lights. `agents.mine` is the player's car among the `sirens`, so the traffic gives way. The lamps and a bus's sign are the uniform `says` in `src/cars.js`.
- The bus: contact points along its sides (`feelers`), five circles for others to keep clear of (`rings`).
- Judged: every number in `rides.js`. From the driver's seat one looks out from just outside the windscreen; no inside is modelled.
- Tested by leaving a car (then a bus) in the lane at about ten places, 45 to 60 s each: no traffic drove through it (at most 1 s, once); where it was not passed, parked cars left no room or nobody came.
- On 27 December 2026, on a busy computer, 1400 × 800, before and after in turn: station 38.0 and 43.6 ms, then 42.9 and 42.8; Sankt Clemens 36.6 and 35.8, then 37.1 and 38.1; phone settings 17.7, then 17.5. `alive.tick` 1.7 to 2.1 ms before, 1.9 to 2.1 after, the same with four cars left. The start grew by about 7 KB gzipped.

### Alarms and shop windows (`src/alarm.js`, `src/shatter.js`)

Built 27 December 2026.

- A parked car hit at 1.1 m/s or more, by the player or by a car that was shoved into it, blinks on both sides and sounds one of three alarms for 17 to 24 s. The four nearest are heard; beyond 200 m they stop. Value 3 for a car's blinkers (`src/cars.js`) means both sides.
- A shop window cracks from 2.2 m/s straight at it and breaks from 4.5. `paneAt` finds the pane; a long front counts as bays of about 4.5 m. At most 12 are broken at once, the oldest is mended first, and all are whole again 230 m away. The shader (`SMASHED`, used in `src/rooms.js`) draws cracks and what stays in the frame; the rest falls as loose pieces, 1300 at most, 420 on phones. Only shops have such panes, not ordinary windows or the landmarks'.
- Shelters at bus stops and tram stops break by the same limits (28 December 2026): `shelter` in `src/shatter.js`, their panes from `hutPanes` and `PANES`, the look from `clearGlass`. A bus shelter that is knocked over loses all its glass. The shelters down on the railway platforms do not break.
- All limits and times are judged or by rule. The car does not drive in through a broken window.
- On 27 December 2026, 1400 × 800: with and without the glass code in turn, no difference at the station or Sankt Clemens Bro. Everything since the commit before (larger map, landmarks, hedges, damage) together: 22 to 22.3 ms, then 23.1 to 23.9 at the station; phone settings 13.4, then 14.4.

### Damage to cars (`src/dents.js`)

Built 27 December 2026. Dents, scraped paint, dead lamps and cracked glass, on the player's car, parked cars and traffic.

- One small table (64 rows, a data texture) holds up to six dents for each damaged car, its broken lamps and its windows. The body shader (`bodyMaterial` in `src/cars.js`) reads the row; row 0 is a whole car and skips all of it. A fleet car's row is the third value of `extra`, the player's is the uniform `mine`. The shadow has its own depth material with the same dents.
- `beat` takes a blow in a car's own axes. Blows within a moment count as one, and a steady push fades away again, so leaning on something leaves nothing. `crumple` in main.js shares a blow between the player and another car, where they touch (`meet`); `dent` is for walls, posts, trams and rolling over. Without the physics it works through `bump`.
- Damage is seen, not felt: a wreck drives as before. A broken headlamp does take its share of the light at night.
- `R`, or going to a place, mends the player's car. A parked car keeps its dents when it is put back; a car in traffic keeps them until it leaves and another takes its place (`whole`). With the table full, whoever was hit longest ago is whole again.
- What a shoved car runs into dents it too (`blow` in `src/physics-work.js`): the worker says where on the body and how hard, only for blows above 90 kN, so weight and wheels on the ground do not count. Traffic that runs into something by itself, without the physics, gets no dents.
- `BATTER` and `shift` are the same sum, in the shader and on the page (for the number plates). Change both.
- Judged: how deep a blow goes (0.4 m at most in front), what breaks a lamp or a window. The creases, scratches and cracks are by rule.
- On 27 December 2026, 1400 × 800, a car park with 28 cars close by, with and without the damage code in turn: 20.4 and 20.6 ms against 20.9 and 19.7 while all are whole; 58 wrecks at once 1 to 1.5 ms more. Nothing extra is fetched.

### Inside cars and buses, and the bus's shape

Built 28 December 2026 after a photo of a bus from the user.

- `src/cabin.js`: nothing in there exists. In the body's shader the line of sight goes in through the pane and walks along a distance function: seats, wheel, dashboard, poles, and people (`figure`: sits, drives or stands). What is beyond is floor, ceiling or the far windows, read from the paint sheet. The user rejected people that looked like Lego: keep the neck, sloping shoulders, features and folds.
- All types share one program; their measures are the uniforms `seats` and `cabinBox`. Do not make variants. It follows "Rooms behind windows"; on Low and phones the define `NO_CABIN` leaves it out for all.
- Only traffic (`lit` above .8) has people. Parked cars and delivery vans are empty (the user's wish), and so is the player's car when nobody drives it (`crew`). It fades out at 26 to 38 m, buses 60 to 90.
- A bus's panes are tinted and mirror more than a car's (`kTint` in `src/cars.js`), the windscreen less so: the user found the passengers too plain to see (29 December 2026). Judged: how dark.
- Ten side blinkers low along each flank, evenly spaced and at one height, as the user says the buses in Aarhus have (29 December 2026). 1.21 m apart, so that they miss the wheel arches; painted in `busArt`, lit in the shader (`rep`): change both. Their exact height is judged.
- The bus is still rigid and 12 m long, though the one in the photo is articulated: a joint would need steering, collisions and physics of its own.
- Who sits in a vehicle comes from `vSeed`: its colour, and a bus's sign. Nothing that changes while one looks may go into it: until 29 December 2026 the blue lamps did, and the crew changed at every flash.
- By rule: who sits where, clothes, hair. No company name or logo.
- Same day, 1400 × 800, before and after in turn at six places: 18.8 to 42.0 and 19.0 to 41.1 ms; Low 7.3 to 12.5 and 6.5 to 12.1. Filling the picture with a bus's side: 1.6 and 4.3 ms.

### The car radio (`src/radio.js`)

Built 30 December 2026 at the user's wish: `N` turns it on and off, `J` is the next song, and it has a button at the top and two in the phone's menu.

- Twelve songs, `coastroad` first (the user's wish), all chosen by ear. On 30 December 2026 the user kept nine and took out twenty others; on 31 December and 1 January 2027 they took out `chrome` and fourteen of eighteen newer ones. Kept of those: `salme` (Nordic piano) and three of symphonic minimalism, `tidewater`, `twelve`, `driftphase`. Not liked: everything like the eighties, everything for a large Romantic orchestra, jazz ballad, mariachi, solo piano. One that is written but not made belongs in `NEXT` in `scripts/radio-songs.mjs`. The daily quota on Hugging Face ran out after about seventeen songs in a day. New ones have English words or none. Have at most two made at once: with three, one ran out of time in the queue. Words and descriptions are ours, in `scripts/radio-songs.mjs`; `node scripts/radio.mjs <id> [seed]` has one made by ACE Music V1 Flash on Hugging Face (about a minute; it uses the user's GPU quota and `HF_TOKEN` in `.env.local`, under the same rule as the other key: only when the user has said so) and packs it with macOS' `afconvert`. The untouched files are in `data/radio`, the packed ones in `public/radio`.
- Its licence claims no rights in the songs. No singer or artist may be named or imitated. The credit "ACE Music" stands under Help and in the README; keep it.
- It is off at the start, and nothing is fetched before somebody turns it on; then one song as it plays. So `figures.mjs` leaves the songs out of the megabytes on the start screen.
- It plays only in the car, not in the Tour, and goes on where it was. It is an ordinary `<audio>` element outside the game's own mix; `S.sound` sets its strength too. A browser wants a real press first: a test needs Chrome's `--autoplay-policy=no-user-gesture-required`.
- `SONGS` stands in both files; `npm test` compares them and looks for the files.

### Bicycles

Built 28 December 2026 after two pictures from the user.

- `src/bicycle.js` is one shape with both frames, basket and carriers; the attribute `part` and the bike's colour decide in the shader what is folded away (`lot`). Pure white, red and green in it stand for paint, leather and tyres. So all are one draw; the shadow still holds every part.
- `src/bicycle-plan.js` has saddle, pedals, grips and steering axis. `bake` in `src/people.js` puts hips, feet and hands there and closes the fingers round the grips. While riding, `aNext` is (angle of the bars, −1) and the shader turns hands and forearms with them. Until then the rider sat 20 cm too far forward. Move a grip there, never in one file alone.
- Parked ones beyond 16 m, and all on Low, are the plain version (about 900 triangles against 3,700).
- Measured in the pictures: the frame. By rule: colours, baskets, who has brown leather.
- Same day, before and after in turn: 19.2 to 40.9 and 19.1 to 40.5 ms.

## Who walks in the streets

The people of `src/people-lab/` (see `docs/FIGURES.md`) are the default since 1 January 2027; the eight older bodies of `src/people.js` are drawn **only** for whoever picks "Original" (the user's wish), or if the worker cannot start at all.

- `alive.cast.modern` says which set counts. While somebody new is being made nobody is drawn there, and then they fade in: never draw the old body as a stand-in. A new crowd must check it too, as `src/guests.js` does. `uFolk` −1 means nobody behind the windows.
- The worker is hired at the very start (`sew` in main.js) and makes `CROWD` strangers while the town is built; afterwards 24 are kept in stock (8 on phones). Whoever comes into view for the first time takes one. After a jump, when the stock is empty, those nobody uses any more are given out again. On phones they are made after the houses. The start waits at most 0.5 s for them.
- The old bodies are still loaded: routes, poses and textures go by them.
- "Unique persons" on the loading page is the estimate under "The figures on the start screen". Each has a number of their own and looks worked out from it.
- Same day, finished build, before and after in turn, seven loads each on a busy computer: medians 4.9 and 5.5 s, in the calmest three pairs 4.8 and 5.1. Hiring the worker later made it no faster. Time per picture with the old 58.6 and 55.7 ms, with the new 59.5 and 54.4.

## Covers, drains and road arrows

Built 1 January 2027 after pictures from the user and five open photos from Aarhus on Wikimedia Commons (`data/references/iron`, with `credits.json`; reference only).

- `src/ironwork.js`: eight patterns on one drawn sheet, which is also the relief. `layIron` runs at the end of `repairs()` in the worker, so nothing is added to the map data: covers in the roadway lie where `props.covers` says, the rest follows the kerbs. They are entries of the list of repairs (`t: IRON`), and the wheels feel those in the roadway.
- `city.kerbs` runs round the **roadway**, which lies to the left of it; the pavement is to the right.
- The page makes the shapes of a square of 48 m when one comes within 85 m (42 on Low) and drops them again. Each corner follows the slope. An outer tile adds its list and takes it back (`things.iron`).
- By rule: where they lie and which pattern. Judged: sizes. No maker's name; the town's arms and "ÅRHUS" stand on the real ones.
- `src/arrows.js`: arrows of 5 m with a slender stem and an even curve, as plain numbers. One of the user's pictures was from Street View and was not modelled from; the proportions are judged from the ordinary Danish marking. Pieces of one part share a height and must not overlap.
- Same day, 1400 × 800, by the station on a busy computer, covers shown and hidden in turn: 75.6 and 74.8 ms, then 63.1 and 63.6, so no difference. Placing them all takes about 20 ms in the worker.

## Pavements

- `src/paving.js` (1 January 2027, the user's wish): the rows of setts between the slabs follow the kerb, to 7 m out, with a mitred joint at corners; then the line of walking streets and paths; what is left, the squares, follows most of its own edges. Until then they ran along the map's axes everywhere. By rule. It cuts the triangles of `slab` in the `ground` worker, in both towns, so the map data is as before.
- Same day, 1400 × 800, without and with it in turn on a busy computer: start 9.9 and 10.0 s (four loads each); pictures at the station 67.7 to 74.8 and 62.6 to 66.4 ms, so no difference. The ground of the inner town has 4 % more triangles, 11 MB more, and takes the worker about 0.3 s longer, mostly after the start.

## Buses

- `city.lines` (build-data, "bus lines"): number `l`, destination `to`, `c` 1 for lines out of town, `r` the streets in order, as index + 1 into `city.roads`, negative against the road's direction. So the order of `roads` and the lines must come from the same `npm run data`. 23 lines, 59 stretches, 3.5 KB.
- They are the official routes as OpenStreetMap has them (`npm run fetch osm-bus`). Routes change, usually at the end of June: fetch and rebuild. Lines 14, 15, 113 and 114 are older entries with gaps, so they are cut into unbroken stretches. Coaches (Flixbus) are left out.
- Holes in a route are closed with the shortest legal way (`mend` in build-data), if that is hardly longer than the hole.
- `board` in `src/life.js` puts a bus on a line, and it follows it to its end or the edge of the map. `a.leg` is its place along the line; `a.next` is something else, the car one waits for. At the last stop it takes up another line from there (`relay`). Who has to leave fades out (`a.out`). Streets with `b` and no ordinary kind (Busgaden, the bus station) are for buses only (`p.bus`).
- The signs are lit from one sheet (`busSigns` in `src/cars.js`), one row for each line and destination. Town buses are yellow, regional ones blue.
- By rule: how often a line runs (`often`), the look of the buses. They do not stop at bus stops.

- `depot` in `src/life.js`: buses parked at the bus station, one in some of its bays (service roads with a number for a name that no line uses). Which bays and colours are by rule.

## Ambulances, police cars and fire engines

- Type `ambu` in `src/cars.js`, two among the traffic. About six in ten are on call (`a.call`): blue lights, `siren()` in `src/sound.js`, faster, slowly through red lights, further towards the middle of the street.
- Others in front of or beside one give way (`a.yields`, `aside`): to the right as far as parked cars allow, and slower only if there was room to pull over (`a.over`). Without that last condition the ambulance crawled behind them. On 27 December 2026, 30 s at three places: 5.4 m/s on average against 5.6 for the others, where it had been 2.3 to 4.4 with the first version; one touch.
- Type `poli` is a police car, two among the traffic, four in ten on call, with the same rules. `police()` in `src/cars.js` draws it after a photo from the user: white, blue slanted blocks, yellow-green below, a row of dashes, POLITI.
- Fire engines (`src/trucks.js`, 30 December 2026, after three photos from the user): `fire`, a pump engine, and `ladder`. One of each in the traffic, six in ten on call, and one of each parked at the fire station where the aerial photo shows them (`engines` in `src/life.js`). The player can take both. No maker's name or crest. Judged: all measures and weights.
- Both were rebuilt on 1 January 2027 after two more pictures from the user: an upright cab, mirrors on arms that reach it, lamps low in the bumper, one row of checks at one height over doors and shutters alike (counted from the middle of the vehicle), a ladder with its seat and cage. `wink` says from how far out a lamp in front is a blinker; blue lamps never blink orange. About 35,000 triangles close by, 23,000 before; the ladder truck filling the picture, shown and hidden in turn: 31.6 and 30.6 ms.
- What is long counts as several circles: `along(type)` and `large(type)` in `src/rides.js`. `big` in a type's measures means built like a bus (wheels, arches), `truck` a fire engine, `blues` where its blue lamps sit. `main.js` has a function `along` of its own, so it imports the one of rides.js as `spread`; mixing them up stopped the game the moment one sat in a fire engine.
- Fire engines keep to streets where two of them can meet (`roomy` in `src/life.js`: 7.9 m, one-way 5.4) whenever there is another way. On call they count as a little narrower (`wide`), or they and a car that pulled over for them wait for each other. In 24 s of traffic at a time (one round of four, then two), before and after keeping to those streets: standing still without a red light 7 % of the time, then 4 %; touching another vehicle 4 %, then 0.6 %. What is left there is mostly buses meeting buses in streets of 6.4 m, which is older.
- By rule: how many there are and where they drive. They have no real destination.
- Lamps that should glare (blue lamps, traffic lights) are not made brighter without end: above about 4 they burn out to white and lose their colour. `src/glare.js` puts a soft coloured disc in front of each instead, on top of the ordinary bloom. No cost could be measured.
- To look: `scripts/drive-look.js` (`d.beside('poli')`, `d.beside('fire')`, `d.beside('bike')`, `d.drive(x, y, heading)`).

## Traffic lights

- The lamps of a bent post follow it (30 December 2026): `bend` in `src/signals.js` is told by `src/posts.js`, and `where` there is the same sum as `pose` in posts.js: change both. They go dark only when the post breaks.
- `city.junctions` (build-data, "traffic lights") holds 32 junctions: stop lines `s` and crossings `x`, each with a phase, 0 or 1. Where lights stand and which direction they are for is from OpenStreetMap. The two phases follow from the streets' directions; the times, the exact spot of a post and the second post across the junction are by rule.
- `src/signals.js` runs the phases (red, red and yellow, green, yellow, as in Denmark) and draws all lamps in three draws. It answers questions: `stop` (cars, bikes), `yield` (turning across people), `crossing` and `walk` (people), `tram`, which also asks for an early green.
- Vehicles are matched to a stop line by place and heading, not by their route. People ask in `signal()` in `src/life.js` before they step out: at the kerb, or at the edge of the crossing where the ground is level. Only those whose way leads over the crossing ask (`over`); others walk on round the corner. `a.on` is the crossing one is on, `a.red` the one waited for.
- Cars plan their way 45 m ahead (`a.route`, `ahead45` in `src/life.js`). Who turns left gives way to oncoming cars and to the player (`giveWay`): it compares the two planned paths and stops before the other one's lane. After 30 seconds of waiting one goes anyway. In 90 seconds at each junction this took left-turn collisions from 50 to 15.
- Where no lights rule, the small street gives way to the larger one (`rank`: tertiary and up, ordinary streets, then living streets and service roads), and equals give way to the right. Give-way signs in the map are not read. In 90 seconds at each of 14 places this took collisions there from 108 to 48, for about 0.1 ms per picture.
- Two cars whose ways cross settle once who goes first and keep to it (`deals`, `settle` in `src/life.js`). Do not work it out afresh at every step: the answer turns with the cars, and both end up waiting nose to flank. Whoever's nose is already in the crossing goes first. The turn passes on if it is not used for 3 s, or if its owner stands at a red light (`a.halt`, the car at the line itself; `a.red` is also true for the queue behind it).
- `keepClear` keeps a car out of a junction it could not leave. `a.next` is the car one waits for; a ring of them is found by following it, and one is let through.
- On 25 December 2026, 90 to 120 s at the worst corner (250, 63), before and after: cars waiting more than 6 s without a red light 25 to 57 % of the time, then 1 to 6 %; longest wait 87 s, then 21 s. Collisions and red lights the same, about 0.03 ms more per step. Runs differ a lot, so take several.
- Until 1 January 2027 seventeen junctions along the join stood in both towns, each with a clock of its own, so bikes and cars waited at green for the other one's red. `ownLights` in `scripts/outer.mjs` leaves them to the inner town; `npm test` checks.
- To test: run `alive.tick` and `letbane.tick` (`alive.agents.rail`) in a loop with a watcher in the middle of a junction, and count who passes on red. On 25 December 2026: 2 of 1166 cars, 1 of 1043 bikes, 0 of 112 trams. The broad crossing at Europaplads still lets some people over, because the ground beside it is level.

## The Tour (key `O`)

Until 28 December 2026 there were two: one unbroken flight of five minutes, and these clips as "Tour 2". The user had the flight removed (`src/tour.js` in commit 59e0a6a has it); what is left in that file is the curves and the panel.

- Skies: `lookOf(time, weather)` in main.js is a sky as plain numbers, `mixLook` mixes two and `showLook` shows one. `setTime` and `setWeather` use the same. Every value must be a number in all four times: one that is missing gives NaN when mixed, seen as black windows with a white glow. While a sky changes, the two reflection maps are renewed in turn, only when it has moved enough.
- The car lane under Dokk1's terrace is the open car park at street level. The real automatic car park below ground is not modelled.
- `scripts/tour-check.js`: `await c.check(i)` lists what a flown clip would touch within 2 m of the drawn scene; `c.way(points, height)` finds the clearest line along a street.
- It never changes the player's own time and weather (`time`, `wx`). Taking over fades back to them in 4 seconds; stopping returns to where one was.
- The last clip has `card`: `src/ending.js` lays the name and the town in figures over a slow picture of Magasin. Letters have a dark edge so that they can be read on anything.

Built 28 December 2026. `src/clips.js`: 56 clips with cuts between them, 3 minutes 30 seconds: 22 in motion, of 5 to 8.5 seconds, and 34 stills of 1.6 to 3 seconds of the other landmarks and rooms. `CLIPS` is the table, one line per clip; `shoot()` turns a line into positions every 0.02 s and runs in node (`npm test`).

- The user directs it with pictures. These begin at the user's pictures, so do not move their starts: Magasin (always the first clip, through three pictures), Salling Rooftop (its end too), Domkirken, Mindet og De Fem Søstre, Den Gamle By, Aarhus H, ARoS, Lighthouse and Isbjerget, Bogtårnet. The others were chosen by us.
- What the user decided: no clips of Aarhus Ø, Møllestien, the harbour crane, Busgaden, the old Vor Frue Kirke, Ceres Corner, Tivoli Friheden, Bindesbøll Byen, Gellerup (nor its church and bath), the rowing stadium, Aarhus City Tower, Bruuns Galleri, Søauditorierne, Sankt Lukas Kirke, Den Permanente, the water tower by Ringgadebroen (the one on Randersvej instead) or Skejby. Aarhus Stadion shows the match from inside. The university is a long, slow one, early on. Before the clip at Bogtårnet come two called "You can drive all cars": an ambulance on call up Hjortholmsvej, seen from high behind, and a bus out of the bus station by night, from bay 15, which `depot` leaves empty. Then "... but drive carefully!" at Bogtårnet. On Kulbroen it ends looking back along the bridge. No driving inside ARoS, only stills. In the cathedral left, right and left round the chandeliers, never through them, leaning gently (`ease` smooths the lean). At De Fem Søstre round to the left before the tower. The camera leans in both. The Dome is one clip, half round below its opening while the colour turns (a `tone` between two whole numbers). Domen on Pier 2 is a short still near the end. On 31 December 2026 they took out Kystvejen, put Aarhus Stadion in its place, and asked for one clip of Ringgadebroen and Volume Village together, by night: it comes after Kulbroen, along the arches, over the bridge between two masts, and down into the yard. On 2 January 2027 they took out Dokk1, Brabrand Sø and the insides of the town hall and Musikhuset. Titles keep the places' Danish names, but words that join them are English ("and", "at", "on").
- `how`: `fly` has keys of place, height, what to look at (a point, or heading and tilt) and pace; `drive` a path, `lane` metres to the right of it, speed, view, `from` metres into it, or `film`, a fixed camera by the road; `walk` a path and `look`, also a list of [seconds, heading, tilt]. `sky` is [time, weather]. `bank` is how far the camera leans at most, left and right. `cut` goes straight on from the clip before, without black.
- `still` and `indoors` make a line for a still. Its heights count from the ground at the place looked at. `tone` picks the Dome's colour.
- Bogtårnet is a real collision: `real` hands the car to the game's own driving and physics, then slows time down; `round` is the camera round the car. `cars` places other vehicles (`stage` in `src/life.js`), and `meet` times the police car so that it is there when the car arrives. After the first touch it rolls on from where it is until the physics takes it (`cast`); until 28 December 2026 it went by the clock from then on, and in 2 of 6 plays it was gone 27 m further on. With the change: hit in 8 of 8. The camera that goes round it rises over any car that comes in its way (`others` in `lens`): once the police car rolled right into it. The driver of a clip has the red hatchback unless it says `ride` (type, colour, `call` for blue lights, `sign` for a bus); the player's own car comes back afterwards with its colour and dents.
- A driven clip must not touch anything: follow the points of the street in `data/city.json` and keep clear of `props.cars` (in Fiskergade, the clip "Experience typical Danish weather", that means `lane: -.75`). `empty` clears moving traffic that many metres round the way.
- "Letbanen at Navitas" (30 December 2026, from the user's picture; a rainy evening, as they asked): the car brakes at Nørreport and waits (`stop`) while a tram crosses. `tram` leads the nearest tram of a line (`lead` in `src/tram.js`), `lights` gives its direction green; both go on by themselves afterwards. The two buses that stand are placed, the rest is ordinary traffic and differs from time to time.
- Six stills of the named houses (30 December 2026, chosen by the user): Aarhus Brandstation, Badeanstalten Spanien, Politigården, Vor Frue Kirke, Scandinavian Center, Retten. Each has another sky than its neighbours, as they asked; Spanien must stay at night, for the neon.
- Four more stills on 31 December 2026, asked for by the user: Aarhus Street Food, Kampanilen (so the rule about Aarhus Ø has this one exception), Ole Rømer Observatoriet and Jydsk Væddeløbsbane.
- A bus comes the other way in Park Allé, a police car and an ambulance at Bogtårnet.
- Domkirken flies through the real door: `into` fetches the room beforehand, and the scene changes in the doorway, in the very picture that passes it (`within`): two pictures late showed the walls from behind. `ledge: 'ring'` puts the real visitors in the ring of ARoS.
- While a clip plays, the places of the next two are fetched too (`tour.next` and its `then`, `to` in the `tick`s of wards, homes, store and marks), and rooms three clips ahead. Between clips the picture is black until `ready` in main.js; after 8 s it goes on to the next.
- Stills played in order on 28 December 2026, 1400 × 800: black for 0.1 to 0.2 s, 0.8 to 1.2 s three times. With only one place fetched ahead it was up to 3 s.
- To find a pose from a screenshot, fit the camera to known corners (58° upright). After moving a clip, look at pictures at several times (`dev.clips.start(i)`, then `.time`) and mind columns, trees and stairs.
- Flying: `span` in `src/foot.js` says what is below and above. Whoever is below a bridge stays there; before, one was thrown up onto Bruuns Bro.

### The Tour as a video (`npm run film`)

Built 28 December 2026 for LinkedIn. `scripts/film.mjs` builds the game into a temporary folder, opens it in a hidden Chrome and films the Tour picture by picture: 1920 × 1080, 60 a second, H.264 and AAC in an MP4, in `film/` (never committed). Only on a Mac: the encoder is the system's own (`scripts/film/encode.swift`), so nothing is installed.

- `scripts/film/page.js` runs in the page. It replaces the game's clock (`performance.now`) and its `AudioContext`: each picture is 1/60 s after the last however long it takes, and the sound is worked out in the same steps. While anything near is missing (`missing()`), the world stands still (`PAUSE`). A new thing that comes later than the start needs a line there. What only moves on by `dt` never finishes while the clock stands: the maps of light get a time of their own.
- `window.FILM` is the only thing the game knows of it: `far` in `src/lean.js` multiplies every view distance, `FILM.span` widens `SPAN`. Without it both do nothing. A new view distance should be multiplied by `far` as well.
- Name, ending and black are drawn onto the picture by the script, with the places and letters the page has given them, since the page's own fades follow the clock on the wall. Sources stand at the bottom of the last clip.
- On 28 December 2026: 12,062 pictures in about 30 minutes, 3 min 21 s, 509 MB at 20 million bits a second, 29 at most (guides to LinkedIn name 30 as its limit; not confirmed by LinkedIn). Look the whole film through before using it: traffic and physics differ from run to run.
- To try something: `npm run film -- --from 9 --to 9`, or everything at `--fps 10` (about 7 minutes). If memory runs out: `--far 1.5`.

## Camera, colours and worn surfaces

Built 30 December 2026 at the user's wish, to look less like a game. Judged against five open Mapillary photos (beer119, tryl, mapnerd_dk, CC BY-SA; in `data/references/photoreal`, reference only) from the same spots, hour and weather.

- **The user wants the colours saturated**: a softer curve, lower saturation and paler reds, yellows and greens were built to match the photos and rejected the same day. Curve, exposure, contrast and saturation in `DEFAULTS` are those of before; do not make them paler again. The sky was liked and stays: a deeper blue by day (`deep`) and brighter under cloud (`shine`), for the eye only (`seen` in main.js), while mirrors keep the old one.
- `src/look.js`: a somewhat stronger vignette and faint grain.
- The eye ("Eye adapts", `S.eye`): the mean light of the picture is kept in one pixel, as a logarithm, and the picture is made at most a third brighter or a fifth darker towards `KEYS` in main.js, which were measured at seven places in eight skies. Faster into light than into dark; at once after a jump. From looking down at the road to looking at the sky: 1.13 to 0.95 in about a second. After a change to `TIMES` or `GREY`, measure `KEYS` again.
- Rooms have their own (`eye` in `src/halls.js`), so `src/inside.js` turns this off there. Low and phones have neither the eye nor the grain.
- `regrade` in `src/look.js` moves settings saved with the old picture to the new, but leaves those the player changed. Raise `presetVersion` with the next such change.
- Walls (`src/mesh.js`): broad soft differences in colour and roughness, stronger streaks, soot below sills and splashes at the foot. Not on Low (`LIGHT_SURFACES`).
- Everything new since commit 8b861ba, 1400 × 800, before and after in turn, twice, five places: 23.7 to 35.6 ms per picture before, 24.5 to 37.3 after, most often 0 to 2 ms more; Sankt Clemens Bro by itself, longer: 22.0 and 23.0. Low 9.2 to 11.3, then 9.8 to 12.0. The eye alone: no difference. Start, five times each: 4.2 s and 4.2 s.
- Indirect light was proposed and is not agreed: ask first.

## Depth of field

`src/focus.js` (2 January 2027, the user's wish): off by default, "Depth of field" in the graphics panel (`S.dof`, `dofStrength`, `dofFocus`). It belongs to no preset, so a preset neither turns it on nor off.

- In focus is the player's car when seen from outside, otherwise whatever is in the middle of the picture, followed with a short delay; a number of metres in the panel fixes it.
- It is put on after ambient occlusion and before the temporal blend, which evens out its grain. The alpha must pass through unchanged (`src/taa.js` reads it). Not with "Before | after" or the other views.
- By rule: how strong it is. The blur grows as in a real lens, up to 1.8 % of the picture's height.
- While off nothing of it is made or drawn.
- A pixel that is no number must not reach the blur, which spreads it to a white spot. Until 2 January 2027 windows gave some, in one row at eye height: the doorway in `src/rooms.js` divided by a slope with the wrong sign when one looked down by less than a ten-thousandth. `sound` in `src/focus.js` leaves such pixels out. To look for more: draw the scene to a float target and tip the camera in tiny steps.
- Same day, 957 × 1149, off and on in turn, twice to three times: 24.3 to 25.4 and 24.6 to 25.7 ms at the station, 20.9 to 21.7 and 20.8 to 22.8 by Ceres Plaza. Not tried on slow graphics cards.

Tilt-shift (the same file and day, the user's wish) makes the town look like a model: "Tilt-shift" in the panel (`S.tilt`, `tiltStrength`, `tiltAt`, `tiltWidth`), off by default and in no preset. A band of the picture stays sharp and the blur grows above and below it, whatever the distance (`tilted`; the shader has the same sum). While it is on it takes the place of depth of field. Best from the air. By rule: how fast it grows. Same day, at the station, off and on in turn, four times: 24.8 to 25.4 and 25.1 to 25.7 ms.

The Tour has its own blur for each kind of clip, whatever the panel says (`lensOf` in `src/clips.js`, `post.out.lens`), as the user set it: flying and stills automatic at 3, driving .5 at 7 m, walking .4 at 4 m, and the two stills inside ARoS tilt-shift at 1.2, 50 %, 33 %. Not on Low or phones.

## Temporal anti-aliasing

`src/taa.js`, on by default; "Temporal AA" under Detail in the graphics panel (`S.taa`) turns it off. Each picture is drawn a fraction of a pixel to the side and blended with those before.

- What stands still is found again from its distance and the camera. What moves must be listed in `post.out.things` (main.js): who, x, height, north, heading, half length, half width, height, and 1 if it has arms, legs or wings. A new kind of vehicle or animal that is not listed gets blurred.
- Things too fast to be found again are laid on top afterwards, like the rain (`post.out.rain`). Drawn with the rest they would fade away.
- A material that shows something other than its own surface, like the rooms behind windows, writes alpha 2 and then leans on the newest picture. Alpha up to 1 is still how much ambient occlusion counts.
- Ambient occlusion is put on before the blend, except when "Before | after" is on.
- The card of the city guide moves the picture aside (`setViewOffset`). Whatever turns depth back into a place must add that: `uOff` in `VIEWPOS` (`src/look.js`). Until 1 January 2027 it was left out, so with the card open nothing was found again and roofs flickered: 17 to 18 grey levels of 255 on one tiled roof, then 2.1 to 2.2, as without the card.
- The history stores the distance in its alpha. That is how ground that comes out from behind a car is recognised; without it the car drags a smear.
- To judge it: compare with the average of 36 pictures shifted within a pixel, standing still and moving. On 25 December 2026, window 1400 × 800 at 1.5×: 2 to 4 ms more per picture, or 1 to 2 ms with 2 edge samples instead of 4.

## Moving around

The menu: Map and Tour first, then Drive, Walk and Fly; help, sound, full screen and bug report are icons at the top right (`#tools`). Time and weather share one button that opens a small panel with a row for each (`src/air.js`, 30 December 2026, the user's wish: two icons that only stepped on were unclear); `T` and `V` still step. Phones open the same panel from their menu. Help is closed at the start (`H`); its lines are in `HELP` in main.js.

Space jumps while walking (`leap` in `src/foot.js`): about half a metre, once for each press, indoors too.

`K` pauses (`freeze` in main.js, 1 January 2027, the user's wish): traffic, people, trams, water, loose things, visitors in the rooms and the Tour stand still, and the sound is off, but one can still look round, walk and fly. What moves by itself gets the step `MOMENT` (a millionth of a second, never 0, since some divide by it) and the clock less `lost`; traffic stays round `held.at`, so nobody is taken away. A new thing that moves must use `step`, not `real`. The car goes on at the speed it had. A jump to another place, or starting the Tour, ends the pause. `window.PAUSE` is the other one, for tests: it stops the player too.

Three modes, `E` walk (or into the car beside one), `X` fly, `C` changes the camera in the car. `src/foot.js` holds walking and flying, `src/places.js` the special places (the first nine have a number key) and `src/map.js` the map: small in the corner, large when clicked or with `P`.

- Driving and walking collide with the distance map (`world.dist`) and round obstacles (`world.block`). Flying uses `solids()`, which knows the height of each house.
- In the car a drag with the mouse turns the camera round it, or the head in the windscreen view, and it glides back when let go (`glance` in main.js, 30 December 2026, the user's wish). Not on touch, where swipes were rejected.
- `who()` in main.js is whoever is being followed: car, walker or flyer. Use it, not `me`, for anything around the player. `me` is always the car.
- On the large map a click goes to the nearest street within reach: `goal` in main.js, in the car only streets with room for it, and on the level the street belongs to (Sankt Clemens Bro). The places are markers there. The map is drawn from `city.ground` as vectors when it rests, and stretched from the last picture while it moves; a new kind of ground needs a colour in `GROUND` in `src/chart.js`.
- `src/chart.js` draws the town (`plan`) and the open land, sea and plain houses round it (`around`). Shadows follow the real heights of the houses. `NAMES` lists the buildings that get the landmarks' colour, beside the places marked `solid` in `src/places.js`.
- A new place needs a line in `LOOK` in `src/places.js`: icon, importance (1 to 3: how soon its name shows) and perhaps `solid`. Without one it is a plain dot. Markers that would cover each other become one with a number; a click on it zooms in (`group`, `press` in `src/map.js`).
- The search field (`src/search.js`, 30 December 2026, the user's wish) looks through the places, 637 houses and 1273 streets with a name in OpenStreetMap, in the whole town. `public/data/names.bin` (23 KB, `scripts/names.mjs`, made by `npm run outer`) is fetched when somebody turns to the field, not at the start. While something is typed, only what was found keeps its marker. Arrow keys show a result on the map, Enter or a click goes there; Cmd or Ctrl and F turns to the field. å, æ and ø may be written aa, ae, oe or a, ae, o, and skt finds Sankt. Addresses are not in it. The nine filling stations built by hand are added from `src/marks/plan.js` (`STATIONS`).
- Two fingers zoom the large map, also when they come down on markers, and Safari's own page zoom is held back there (30 December 2026).
- A name of the city guide stands in the middle of its house, and `visible` in `src/guide-layout.js` follows the line to the eye through that house as far as the house reaches (`solid.reach`, at most 130 m). Until 2 January 2027 it was 55 m for all, so City Vest and other large houses had no name from the street.
- The large names of the parts of town (`PARTS` in `src/map.js`) are placed by eye.
- A place has a point to stand at and a point to look at. In the car one lands on the nearest road, so a place on a promenade can be up to 90 m off.

## Touch

- `src/touch.js`. The body has the class `touch` on a phone or tablet, and elsewhere from the first touch until a key is pressed; all of the phone's layout hangs on it.
- Driving has a left and a right button at the bottom left, gas above brake at the bottom right, and the street's name at the top (30 December 2026, the user's wish; a wheel turned by swipes and before that a stick were both rejected). A finger may slide from one side to the other. They count as keys, so the steering is as gradual as on a keyboard.
- On a phone only the stick or the two steering buttons, two pedals (or jump, or up and down), the speed, the street's name and one menu button show (29 December 2026, a proposal the user approved: the buttons had cluttered the picture). A door button shows when the car stands still or one stands beside one, a siren button only with blue lights; there is no handbrake and no small map. Everything else is in `MENU` in `src/touch.js`, which presses the ordinary buttons (`#modes`, `#tools`), hidden on touch. A new button up there needs a line in `MENU` too; the bug report is under Help.
- The stick, steering buttons and pedals fill `pad`, key code to a number from 0 to 1, and `on()` in main.js reads it like the keys. That is why steering is gradual. Buttons that act once send a key press.
- The credits at the bottom are one line at every width (29 December 2026, the user's wish): the size follows the width (87 is the line's length in letters' heights), and narrow windows get a short one. The full list is under Help. A new source belongs in both and in `scripts/film.mjs`.
- The user wants it simple on phones: no graphics panel and no frame rate there; time and weather are one entry in the menu. A phone starts on the Low preset (`remembered` in `src/panel.js`), since 28 December 2026 without shadows and rooms. Resolution is at most 1.75, 1.5 or 1.25× by level (29 December 2026; at 1× the user found it coarse), and `resolution` in `src/look.js` takes it down where it is too slow and up again as soon as it can. Emulated on a Mac, 1 and 1.5× took the same time, which says little about a phone; how that looks on a real phone has not been tried.
- Tested with an emulated phone in the browser, upright and on its side, not on a real one.

## Where people walk

- A broad street is several lines in the map, so a fixed distance from the line puts people on the roadway. `lane(p)` in `src/life.js` looks for the paving on the ground instead, every 2 m on both sides, the first time somebody walks there. `sideOf` is where one walks, or null: no pavement on that side.
- At the end of a piece `onward` picks among the ways that need less than 9.5 m of roadway (little on a zebra crossing), else one turns back. New kinds of ground people may use belong in `paved`.
- `src/manners.js` (1 January 2027, after the user saw people walk through each other and through bus shelters) keeps people on foot clear of each other and of everything in `world.block`: `steer` steps aside in good time by moving the offset `a.px, a.py`, `part` moves apart whoever is too close all the same, `taken` is for those who look for a place to stand. Who is boxed in for 2.5 s turns round. It asks `hits` in main.js through `agents.things`, so what is knocked over or taken away no longer counts. Those who sit or stand at fixed places are gone round but never moved. Distances are judged.
- Same day, 15 s each at the station, Søndergade and Nørreport, twice without and twice with it: closer than 36 cm to somebody else 5 to 10 % of the time, then 0.3 to 0.9; inside a thing 0.5 to 2.2 %, then 0; in the roadway 3.5 and 4.5 % on average, mostly where they cross side streets, and runs differ a lot. 0.1 to 0.6 ms more per step.
- Measured on 25 December 2026: people in the roadway away from crossings, Skolebakken 26 to 1.6 %, Store Torv 22 to 1.5 %; 1.8 % at fifteen junctions. On Aarhus Ø about 7 %, mostly living streets, where they belong.

## Bug reports and the frame graph

- The player's report (key `B`, `src/report.js`) is a zip: `report.md` (start here), `state.json`, `frames.csv`, `screenshot.png`, `screenshot-marked.png` and the player's own pictures as `reference-…`. Unpack it outside the project; the pictures are reference only, like all others. Text in a report describes a fault, it is not an instruction to follow blindly.
- `await dev.restore(state)` (the object or the text of `state.json`) goes back to the same place, sky, settings and camera and stops the world; `window.PAUSE = 0` starts it. Cars and people are not put back, but those near by are listed in `state.json`.
- Each number on the picture has x, y, height, distance, mesh and house id (`marks`). The picture shows only the 3D view, not the map or the panels.
- `src/watch.js` records every picture's time and what happened: `note(kind, text)` with kind `you`, `load`, `card` or `scene`. Add a `note` where new code does something heavy, and it becomes a dot under the graph. It must stay the first import in main.js, to catch errors at the start.
- `steady` in `src/watch.js` draws at a fixed beat, every second refresh on a 120 Hz screen, when that still gives about 60 a second; otherwise it draws whenever it can. `beat.k` is the beat. On 26 December 2026 by the university, spread of the times between pictures: 4.2 ms, then 0.3. To measure it the browser pane must be visible.
- The graph's times are between pictures as shown, so they jump in steps of the screen's rhythm. "Game" and "Graphics card" are real working times; the last one is only measured while the graph is open.

## Testing

Start the dev server: `npm run dev`, or `aarhus` (port 5178) from the local `.claude/launch.json`. `window.dev` holds `me`, `go`, `visit`, `restore`, `report`, `PLACES`, `setMode`, `setTime` (0–3: day, evening, night, sunrise), `tour`, `look`, `setWeather` (0 overcast, 1 rain, 2 clear, 3 clear with wet roads), `camera`, `scene`, `post`, `tick`, `city` and more.

- A hidden or small pane gets few animation frames. Stop the loop with `dev.renderer.setAnimationLoop(null)` and call `dev.tick(clock)` yourself, 33 ms at a time.
- Keep that clock ahead of `performance.now()`; going back gives harmless sound errors ("setTargetAtTime non-finite").
- `window.PAUSE = 1` stops the world but keeps drawing, for pictures from a camera you place yourself.
- `npm test` (`test/game.test.mjs`, under a second, no browser) checks workers, rooms, maps after a jump, walking, shared shapes and the published tiles. GitHub runs it before it publishes. Add a case for a fault that is mended.
- Frame time: render, then `gl.readPixels`, the median of 50. It varies from day to day with what else the computer does (11 or 17 ms for the same street), so always measure the version before the change in the same sitting. On 25 December 2026: 12 to 17 ms in the old town, window 1400 × 800, resolution 1.5×.
- Graphics memory: open `/scripts/gpu-mem.js`, then `const g = await import('/scripts/gpu-mem.js'); g.open('/')`, wait until the packing is done (about a minute), `g.sum()`. Figures under "Graphics memory" above.
- Try building without touching `dist`: `npx vite build --outDir <somewhere else>`. Served from the root of a server it needs `BASE=/`, or the page stays empty.
- Cars and other `reflect()` materials have two strengths in `TIMES`/`GREY` in main.js: `car` for what they mirror, `fill` for the daylight on them. Turn down `car` if they shine too much, never `fill`, or everything in the shade goes black.
- Wet ground and water (`mirrorBanks` in `src/water.js`) mirror the light map `uSpill` (shops and lamps), so only walls that are lit shine in them. Never guess shop fronts by rule there: that made blinding patches in the canals below plain walls.
- Under cloud the sun is nearly off in `GREY`: real overcast light has no sharp shadows. Do not turn it up for more contrast.
- The cathedral's floodlight is a formula, `floodAt` in `src/weather.js`, tuned to a night photo: pools at the foot, dim roofs and spire. The fixtures are `props.floods`. `uFloodNear` skips the sum when the cathedral is out of view. The church in Ryesgade is the second box (`wFlood2`, 29 December 2026, as the user said it is lit from below): stronger, and it fades faster upwards. Its four lamps in the pavement are placed in `src/vorfrue.js` by eye. A third building needs its own box, not a second copy of the shader.
- Møllestien has lanterns on the houses (`props.lanterns`); where they really hang is not known.
- Place views: walking arrives at a spot with room in front (`outlook` in main.js).
- Flickering faces (z-fighting): `const z = await import('/scripts/zfight.js'); z.sum(await z.scan())` in the browser console lists visible faces that overlap in one plane. The whole map no longer fits in a tab's memory: use `z.scan({ box: [x0, y0, x1, y1] })` and take it in parts; boxes side by side count nothing twice. Run it after adding geometry. What is left is mostly specks, or hidden behind a cornice. To see it in a picture: keep the camera still, change only `camera.near` by a few percent, and compare; every pixel that changes is fighting (113,000 in 49 views before the clean-up of December 2026, 220 after).
- The depth buffer is reversed and 32 bit (`reversedDepthBuffer` in main.js), so half a millimetre is enough distance. Shaders that write `gl_Position.z` or read depth need `USE_REVERSED_DEPTH_BUFFER` (see look.js, weather.js), and a `Frustum` needs `camera.reversedDepth`.
- `pen.hair()` makes each box and cornice 0 to 6 mm larger than the last, so that crossing ones do not share planes. Keep about 1 cm between a box and what is laid on it. Paving kinds and road paint have their own small steps in `src/ground.js`.
- `weatherize` names a shader after its code and its `customProgramCacheKey`. Materials made by one function with different pieces of shader need their own key, or they all get the first one's look.
- Look at overcast, clear and night, and at the old town after changing anything shared.
