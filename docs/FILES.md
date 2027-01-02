# What each file does

How the map is made and what has been decided: see [AGENTS.md](../AGENTS.md).

| File | Job |
|---|---|
| `scripts/build-data.mjs` | turns map data into game data |
| `scripts/heights.mjs` | measures eaves, ridge and roof type from the 3D model |
| `scripts/facades.json` | facades identified in street photos, by OSM id |
| `src/textures.js` | brick, plaster, tiles, setts, paving (generated) |
| `src/parts.js` | Aarhus parts library: windows, doors, gates, shopfronts |
| `src/buildings.js` | chooses each building's style and assembles it |
| `src/ground.js`, `src/props.js` | streets, river, trees, bikes, lamps, cafés |
| `src/river.js` | river terraces and Frederiks Bro at Magasin |
| `src/landmarks.js`, `src/kit.js`, `src/art.js` | Aarhus Teater, the cathedral's west front, Store Torv's houses; facade toolkit; painted details |
| `src/domkirke-east.js` | The cathedral east of its tower: roofs, transept, stepped gables, turrets, chapels |
| `src/quarter.js`, `src/workshop.js` | Volden, Graven, Drudenfuss, the square on Badstuegade, riverside cafés, bunting, shop signs; shared facade tools |
| `src/busgade.js`, `src/tunnels.js` | Emil Vetts Passage, Telefontorvet and Busgaden: the covered street under the brick house and the lanes under Busgadehuset. The plans in `tunnels.js` also open the houses in the map data |
| `src/passages.js` | Every other gateway and foot passage through a house, from OpenStreetMap's `tunnel=building_passage`. `scripts/build-data.mjs` picks the ways and opens the houses, `src/buildings.js` cuts the walls, this file builds the inside |
| `src/water.js` | River and harbour water: waves, mirrored houses and sky, mud, leaves, rain rings, light from shops at night |
| `src/passage.js` | The grey house by Åboulevarden you can drive under, and Magasin's glass front beside it |
| `src/levels.js` | The two street levels at Sankt Clemens Bro: deck outline, ramps, which level a car or walker is on. Shared by the map builder and the game |
| `src/clemens.js` | Sankt Clemens Bro and Torv: wooden deck, railings, stairs, and the houses around it |
| `src/dokk-plan.js` | Dokk1's outlines: terrace, steps, rooms and pillars beneath, and the two squares with concrete slabs. Shared by the map builder and the game |
| `src/dokk1.js` | Dokk1: folded metal storey, glass hall, terrace, steps, playground figures, and the open street level beneath |
| `src/aros.js` | ARoS: brick blocks, glass gap with the white hall, louvres, roof and rainbow ring, forecourt and ramps, and the Dome; the rise they stand on is `HILL` in `src/levels.js` |
| `src/oe.js` | Aarhus Ø: Lighthouse and its two wings, Isbjerget, AARhus, the bathing huts, Salling Tårnet, wooden decks and the boulder shore. Outlines and storeys from OpenStreetMap (`data/osm-oe.json`, fetched by `scripts/fetch-osm.sh`), shapes after photos. The harbour part of the map is the `NORTH` outline in `scripts/build-data.mjs` |
| `src/navitas.js`, `src/navitas-plan.js` | Navitas: white bands and dark glass, arms on columns, yards, solar roofs, the car park's lift houses. The plan is shared with the map builder |
| `src/rail-plan.js` | The railway's plan: cutting, bridges, track heights. Shared by the map builder and the game |
| `src/graffiti.js` | Shared procedural paint sheet and wall panels for Godsbanen, Institut for (X), the cutting and Ringgadebroen |
| `src/railway.js` | Tracks, platforms, stairs, bridges and trains at Aarhus H, and the raised tracks over Spanien |
| `src/station.js` | Aarhus H: front with clock (real time) and neon wings, round corner, hall across the tracks, train hall |
| `src/bruun.js` | Bruuns Galleri, EY-Huset and the steel rings |
| `src/filmhus.js`, `src/filmhus-plan.js` | The concrete house in Filmbyen with its rusty boxes, and its measures: the stairs one can walk up and the gravel car park |
| `src/sydhavn-plan.js` | The southern harbour quarter: which houses are drawn by hand, and where one can walk on Kulbroen |
| `src/mindet.js`, `src/sydhavn.js` | Mindet 6; TRÆ with its red bridge, Kulbroen, Kultårnet and the houses beside them |
| `src/citytower.js`, `src/dlg.js`, `src/domen.js` | Aarhus City Tower with Comwell; De Fem Søstre; the timber dome on Pier 2 |
| `src/prismet.js` | Prismet on Silkeborgvej: two prisms of blue-green glass on either side of a dark slab, and the low brick house at their foot |
| `src/named-plan.js`, `src/masonry.js` | Which named houses are built by hand and where; friezes, rose windows, stepped gables and spires they share |
| `src/smykkeskrinet.js`, `src/retten.js`, `src/ceres.js`, `src/scandinavian.js`, `src/badeanstalt.js`, `src/kloster.js`, `src/brandstation.js` | Smykkeskrinet, the court house, Ceres Panorama, Scandinavian Center, the public baths, Vor Frue Kloster with its church, and the fire station |
| `src/aarch.js` | Arkitektskolen beside Institut for (X), with A-Huset, C-Huset and ONSITE |
| `src/koen.js`, `src/folkestedet.js`, `src/kaserne.js`, `src/kommune.js`, `src/klintegaarden.js` | KØN, Folkestedet, Langelandsgades Kaserne, Kommunehospitalet and Klintegården |
| `src/marks/kro.js`, `christian.js`, `moellevang.js`, `hasle-kirke.js`, `aaby-kirke.js`, `thors.js`, `ballehage.js`, `kampen.js`, `frederikshoej.js` | Sjette Frederiks Kro, Christianskirken, Møllevangskirken, Hasle Kirke, Gammel Åby Kirke, Thors Mølle, Ballehage Søbad, Villa Kampen and Frederikshøj |
| `src/hotels.js`, `src/rutebil.js`, `src/streetfood.js` with `src/streetfood-plan.js`, `src/romerhus.js`, `src/bestseller.js`, `src/connection.js`, `src/ostbane.js`, `src/biograf.js`, `src/meulengracht.js`, `src/sejl.js`, `src/ship.js` | Hotel Ritz and The Mayor, the bus station, Aarhus Street Food, Rømerhus, Bestseller, the fountain Endless Connection, Østbanegården, Trøjborg Biograf, Meulengracht, Sejlsportscentret and SHiP |
| `src/squares-plan.js`, `src/outside.js` | Ground, edges and walkable heights of Vesterbro Torv, Mølleparken and Hipsterhøjen; tables, seats, parasols and tubs that squares and gardens share |
| `src/vesterbro.js`, `src/perle.js`, `src/moelleparken.js`, `src/hipsterhoej.js`, `src/elviras.js`, `src/via.js`, `src/traehavn.js`, `src/regina.js`, `src/grundfos.js`, `src/salling.js`, `src/havnebad.js`, `src/havnebad-plan.js` | Eleven places from `data/references/NEXT-20-2.md` in the inner town; the plan of Havnebadet says where one can walk |
| `src/moellestien.js`, `src/paradis.js`, `src/mediehus.js`, `src/havnehusene.js`, `src/storehavnehus.js`, `src/centralvaerkstedet.js`, `src/brobjerg.js`, `src/knudris.js`, `src/mejlen.js`, `src/trods.js`, `src/mengel.js`, `src/jyske.js`, `src/skou.js` | Thirteen more places of the inner town, after `data/references/NEXT-20-3.md` |
| `src/marks/amtssygehus.js`, `langenaes-kirke.js`, `vestervang.js`, `marselisborgcentret.js`, `helligaand.js`, `fredenskirken.js`, `kapel.js` | Seven more places of the outer town, after the same list |
| `src/wormhus.js`, `officersbygningen.js`, `aarhusgaarden.js`, `hejmdal.js`, `src/marks/aakollegiet.js` | Five places of the fifth list: Wormhus with Banken, Officersbygningen, Aarhusgaarden, Hejmdal, Aarhus Kollegiet |
| `src/atlantic.js`, `src/pressejernet.js`, `src/postpalaeet.js`, `src/nikolaj.js`, `src/arrest.js`, `src/ceresplaza.js`, `src/ceresfront.js`, `src/ceresplaza-plan.js`, `src/kollegiet.js`, `src/aeggepakkeriet.js`, `src/gruppe38.js`, `src/generationernes.js`, `src/pakhusene.js`, `src/nordrekapel.js`, `src/knudstorv.js`, `src/klostertorv.js`, `src/jaegergaard.js`, `src/frederiks.js` | Sixteen more places of the inner town, after `data/references/NEXT-20-4.md` |
| `src/marks/troejborg.js`, `charlottehoej.js`, `aabytorv.js`, `tangkrogen.js` | Four more places of the outer town, after the same list |
| `src/marks/systematic.js`, `basecamp.js`, `laessoe.js`, `dmjx.js`, `campus.js`, `aabyhoej.js`, `skoejtehal.js`, `arena.js`, `stakladen.js` | The nine of them in the outer town |
| `src/nicolinehus.js`, `src/nicolinehus-plan.js` | Nicolinehus with its arcade, terraces and the containers beside it; what was put right in the map there |
| `src/hall-mad.js` | Markedshallen, the food hall in Nicolinehus, from inside |
| `src/kampanilen.js` | Kampanilen on Aarhus Ø: the folded tower, its loggias, the glass clocks that show the real time |
| `src/marks/viby.js`, `ringgadebroen.js`, `blixens.js`, `ole-roemer.js`, `skansen.js`, `skole.js`, `marselis.js`, `bunkeren.js`, `travbane.js` | Viby Torv, Ringgadebroen, Blixens, Ole Rømer Observatoriet, Skansepalæet and Skansen, Frederiksbjerg Skole, Hotel Marselis, Kulturhus Bunkeren and Jydsk Væddeløbsbane |
| `src/ix.js` | Institut for (X) behind Godsbanen: the containers, the pond, the strings of lamps, and the car park P-hus Nord |
| `src/pakhus.js`, `src/voxhall.js`, `src/kunsthal.js`, `src/godsbanen.js`, `src/turbinehallen.js`, `src/jaegergaarden.js`, `src/samso.js`, `src/museer.js`, `src/klostervangen.js`, `src/markus.js` | Pakhus 13, VoxHall and Atlas, Kunsthal Aarhus, Godsbanen, Turbinehallen, Jægergården, Samsøgades Skole, the two museums in the university park, Klostervangen and Sankt Markus Kirke; Langenæs is `src/marks/langenaes.js` |
| `src/katedral.js`, `src/dgi.js`, `src/statsbib.js` | Aarhus Katedralskole, DGI-huset and Statsbiblioteket; Marselisborg Gymnasium and Hasle Vandtårn are `src/marks/margym.js` and `src/marks/hasle.js` |
| `src/prispark-plan.js`, `src/prispark.js` | The car park behind Prismet: its paint, bays and walls as numbers (shared with the map builder); what stands up on it |
| `src/marks/tank.js` | The filling stations, all from one table |
| `src/mejlborg.js`, `src/toldboden.js`, `src/europahuset.js`, `src/ridehuset.js`, `src/politi.js`, `src/johannes.js` | Mejlborg, the custom house, Europahuset, Ridehuset, the police station and Sankt Johannes Kirke; Sankt Pauls Kirke is `src/marks/pauls.js` |
| `src/docks.js` | The harbour in the south: crane, tanks, silos, chimneys, containers |
| `src/shapes.js` | Shapes the four above share: flat faces, columns, beams, pitched roofs |
| `src/tour.js` | What the Tour is made with: curves, the unrest of the hand, the panel with name and help |
| `src/headlamps.js` | The two headlights of the player's car |
| `src/football.js`, `src/match.js` | The football match on the stadium: the game as numbers, and what draws it |
| `src/clips.js` | The Tour: short clips, flown, driven and walked, and stills, with cuts between them |
| `src/ending.js`, `src/figure-text.js` | The end of the Tour: the name and the town in figures; and how those figures are written, there and on the start screen |
| `src/foot.js` | Walking and flying: looking round, collisions with houses, parked and moving cars |
| `src/movable.js`, `src/movable-shapes.js` | The list of things that can be knocked over; what each weighs and its simple shape in the physics |
| `src/physics.js`, `src/physics-work.js` | Real physics (Rapier) round the player: the page's side, and the worker that does the sums |
| `src/manners.js` | People on foot keep clear of each other and of shelters, posts, benches and parked bikes |
| `src/limp.js`, `src/limp-plan.js` | People who are hit fall limp and get up again: drawing them, and the plan of the body |
| `src/crash.js`, `src/posts.js` | What a blow does to the car; lamps, traffic lights and trees that bend and break |
| `src/marks.js` | Landmarks of the outer town: fetched, built and dropped as one comes and goes |
| `src/marks/plan.js`, `src/marks/kit.js` | Where they stand and which houses of the map they replace (shared with the map builder); the tools they are built with |
| `src/marks/*.js` | One landmark each: Marselisborg Slot, Mindeparken, the marina, the Infinite Bridge, the deer park, Gellerupparken, Bazar Vest, Storcenter Nord, City Vest, INCUBA Next, the rowing stadium, Gellerup Kirke, Gellerupbadet, the hospital and so on; `deer.js` and `shore.js` are shared |
| `src/edge.js` | The belt of trees and the barriers that hide the edge of the map |
| `src/dents.js` | Damage to cars: dents, scraped paint, dead lamps, cracked glass |
| `src/alarm.js` | The alarm of a parked car that is hit |
| `src/shatter.js` | Shop windows and the glass of bus and tram shelters that crack and break, and the falling pieces |
| `src/tyres.js` | How the player's car holds the road: grip, locked wheels, slides, rolling over |
| `src/air.js` | The small panel where one picks time of day and weather |
| `src/trucks.js` | The two fire engines: shape, paint, lamps and ladder |
| `src/rides.js` | The types one can drive: weight, engine, grip, size and camera of each |
| `src/skids.js` | The black marks of the player's sliding tyres |
| `src/touch.js` | Touch controls: stick, steering buttons, pedals and buttons that act as keys, looking round by dragging, and the layout for phones |
| `src/watch.js` | Records frame times, events and errors; the frame graph (key F: line, graph, off) |
| `src/report.js` | The bug report (key B or Report): text, marks on the picture and reference pictures, saved as a zip |
| `src/signals.js` | Traffic lights: phases, lamps, and the answers cars, bikes, trams and people get |
| `src/plates.js` | Low street signs on two legs; the plates on the walls are in `src/buildings.js` |
| `src/places.js` | The special places, markers on the map (the first nine also have a number key), with icon and importance |
| `src/guide.js`, `src/guide-layout.js`, `src/guide.css` | City guide on the map and landmark labels (I) share cards and sources, loaded on demand. The map uses its existing search field. Outdoor cards and the lucky key (L) share a flight view. Indoor cards lead to a viewing spot in the room. Streets and squares have no labels in the camera view. A label in another's way slides aside; `RANGE` in `src/guide-layout.js` is how far each rank is seen. |
| `src/guide-view.js` | L chooses buildings with a story and a `model` in the guide catalogue (the hand-built model's source module relative to `src/`, without .js). Flights from the map use the same camera angles, footprint, street frontage and checks for nearby roofs, terrain and trees. |
| `src/guide-data.json` | Danish catalogue covering the building names in `public/data/names.bin` plus landmarks and art. Points use east, north and height above ground or local room coordinates. Each entry's `refs` indexes `sources`. Omit unknown years and creators. Nearby stories are displayed separately. |
| `src/guide-en.json` | English text keyed by Danish name, a space and the x coordinate to distinguish namesakes. Each entry translates the category and any story, plus titles and other fields where they differ. Both languages use the same coordinates and sources. The initial English draft used Helsinki-NLP’s OPUS-MT model for North Germanic languages to English, followed by editorial corrections. |
| `src/map.js` | The map: small in the corner; large, zoomable and clickable with a click on it or key P. Markers, groups, names |
| `src/search.js` | The search field on the large map: narrows places, houses and streets down while one types |
| `scripts/names.mjs` | The names it searches in, `public/data/names.bin`; run by `npm run outer` |
| `src/chart.js` | What the map shows: land, water, streets by importance, tracks, trees, houses with shadows |
| `src/boats.js` | The marina, and the pontoons in Bassin 7: jetties where the photo shows them, boats by rule, rocking when near |
| `src/terraces.js` | Roof terraces on Aarhus Ø: floors, dividing walls, plants and furniture |
| `scripts/sunk.mjs` | Terraces sunk into the roofs of four houses on Aarhus Ø: outlines and depths |
| `src/roofkinds.js` | Which flat roofs on Aarhus Ø are planted or carry solar panels |
| `src/musikhus.js` | Musikhuset: glass foyer with its interior, halls and roofs, banners, and the square with the two pools (`FORUM` and `POOLS` in `src/levels.js`) |
| `scripts/pack.mjs`, `src/unpack.js` | Packs the map and the people small for the browser (originals stay in `data/`), and opens them again in the game |
| `src/vorfrue.js` | Vor Frue Kirke, the Catholic church in Ryesgade: tower front, spire, chapels, flying buttresses, nave and choir |
| `src/inside.js` | The rooms one can walk into: loads an inside when somebody comes near, shows it through the open door and moves the walker in and out; also ramps, roof and ring (ledges) |
| `src/church.js` | The cathedral as such a room: its door, light by the hour |
| `src/stuff.js` | Collects walls, boxes and turned shapes into one mesh, for the insides |
| `src/domkirke-plan.js` | The cathedral's measures and where one can walk inside |
| `src/domkirke.js` | The inside of the cathedral, worked out in a worker: walls, vaults, organ, pews, pulpit, altar, and how the light spreads |
| `src/domkirke-brass.js` | The cathedral's chandeliers, what stands out from its memorials, chairs |
| `src/domkirke-art.js` | The altarpiece, paintings, memorials and gilded scrolls, drawn by code |
| `src/domkirke-room.js` | Makes the inside something to draw: its shader, windows and scene |
| `src/church-sound.js` | The echo and the quiet organ in the cathedral |
| `src/aros-plan.js` | Measures of ARoS inside, the tunnel, the Dome, roof and ring, and where one can walk |
| `src/aros-inside.js` | The inside of ARoS and the Dome, worked out in a worker: hall, spiral stair, galleries, tunnel, and how the light spreads |
| `src/aros-art.js` | The posters, paintings and signs in ARoS, drawn by code |
| `src/aros-room.js` | Makes it something to draw: shader, glass, the Dome's opening, visitors |
| `src/aros-door.js` | ARoS as a room to walk into: doors, light by the hour, the Dome's changing colours, the lift, visitors in the ring |
| `src/aros-sound.js` | Echo and murmur in the hall, the long tone in the Dome |
| `src/halls.js` | The other rooms: town hall, theatre, tropical house, Dokk1, Musikhuset, crypt church, Møntmestergården. Their doors, spots, light by the hour; `hall()` makes each a house for `inside.js` |
| `src/hall-raadhus.js`, `hall-teater.js`, `hall-tropic.js`, `hall-dokk.js`, `hall-foyer.js`, `hall-krypt.js`, `hall-stue.js` | One room each: its shapes, lamps and people, worked out in a worker |
| `src/hall-shapes.js` | What those rooms are built of: walls with holes, floors, stairs, railings, vaults, leaves, glass; and `bake`, how the light spreads |
| `src/hall-bits.js`, `src/hall-art.js` | Furniture, lamps and plants; the drawn sheet of signs and pictures |
| `src/hall-work.js` | The worker: fetches only the room asked for |
| `src/hall-room.js` | Makes a room something to draw: one shader for all, leaves, glass with the town behind it |
| `src/hall-sound.js` | Echo, murmur, drops, the bell in Dokk1, piano and clock, all synthesised |
| `src/glare.js` | The glow round traffic lights and blue lamps |
| `src/yard.js` | Gatherings at Institut for (X), Godsbanen and Volume Village. Seats, groups and short walks use the street crowd in `life.js` |
| `src/marks/volume.js`, `src/volume-plan.js` | Volume Village below Ringgadebroen; its axes and the coloured lamps, which the bridge reads as well |
| `src/floodlight.js` | Coloured light on walls and ground at night, worked out once and laid over them |
| `src/guests.js` | Visitors: the town's people, standing, sitting or strolling in a room or on a roof |
| `src/ledge.js` | Floors in the open that the map does not know, on a grid; the terrace and steps of Dokk1 |
| `src/rooftop-plan.js`, `src/rooftop.js` | Salling Rooftop: where one can stand and the lift; timber seats, plaza, stage, terraces, pavilion and the walk over the street |
| `src/raadhus.js` | Aarhus Rådhus: marble blocks, vaulted south wing, clock tower (shows the real time), fountains and the south square |
| `src/tram.js` | Letbanen: tracks, wires, platforms, shelters and moving trams |
| `src/magasin.js` | Magasin: facade, clock (real time), signs, poster, flags |
| `src/cabin.js` | What one sees through the windows of cars and buses: seats, driver, passengers |
| `src/bicycle.js`, `src/bicycle-plan.js` | The bicycles, ridden and parked; where saddle, pedals and grips are, shared with the riders |
| `people.html`, `src/people-lab/` | [Figure studio](FIGURES.md), a separate viewer for comparing people and the shared generator for the optional procedural cast |
| `src/people-lab/individual.js`, `population.js`, `population-work.js` | Per-person appearance, motion, mesh cache, distance detail and background generation |
| `src/prop-geometry.js` | small coloured shapes shared by bicycles and street props |
| `src/life.js`, `src/people.js`, `src/cars.js` | traffic with ambulances, police and fire engines, cyclists, pedestrians who stop, chat, phone and carry umbrellas, delivery vans |
| `src/fade.js` | How people and cars fade in |
| `src/weather.js` | Weather and wear, all generated: grey sky, rain, wet ground that mirrors the houses, puddles, dirt, curtains, fallen leaves. The clear sky with its clouds is here too. **V** switches overcast, rain, clear, and clear with wet roads |
| `src/look.js` | The finished picture: ambient occlusion, bloom, an eye that adapts to the light, tone mapping and grading, drawn on top of the scene in high dynamic range |
| `src/lean.js` | Half-size textures for phones and the Low preset |
| `src/loading.js` | Counts finished shaders for the start screen and waits for the first picture |
| `src/gpu-memory.js` | The memory figures in the graphics panel, worked out only while it is open |
| `src/squeeze.js` | Packs the large textures to a quarter of the memory on the graphics card itself |
| `src/focus.js` | Depth of field and tilt-shift, both off by default: what lies nearer or further away than the focus, or above and below a band of the picture, is blurred |
| `src/taa.js` | Temporal anti-aliasing: blends each picture with the ones before it, following the camera and everything that moves |
| `src/panel.js` | Graphics panel. **G** opens it; settings are remembered in the browser |
| `src/crew.js`, `src/build.js`, `src/build-jobs.js` | Loading: workers that build surfaces, ground, houses, cars and people at the same time, the houses nearest the start first |
| `src/tiles.js`, `scripts/tiles.mjs` | The town in tiles of 512 m: cutting it up, and opening it in the game |
| `scripts/figures.mjs`, `src/figures.json` | Counts the figures on the start screen; the result, which `vite.config.js` writes into the page |
| `scripts/outer.mjs`, `scripts/ward.mjs`, `scripts/raise.mjs`, `scripts/shapes.mjs` | The outer town: which tiles changed, one tile from raw map to finished data, streets that pass above others, and the geometry both builders share |
| `scripts/fetch-terrain.mjs` | The lie of the land out there, from Mapterhorn |
| `src/wards.js`, `src/ward-lay.js` | The outer town's tiles as they come and go: the page's side, and the worker's |
| `src/far.js` | The outer town from far away, and what the map draws of it |
| `src/over.js`, `src/overpass.js` | Raised streets out there: how high, and what they look like |
| `src/homes.js`, `src/distant.js` | Houses near the player, made when they come near, and the simple ones and simple ground that stand further away |
| `src/store.js` | Keeps large shapes packed and takes those far away off the graphics card |
| `src/townmaps.js` | The maps shaders ask about walls, heights and light, for a square that follows the player |
| `src/light.js` | Light that knows the city: at the start the graphics card works out how much sky every spot sees and what colour the walls around throw back. Also the light that shops and lamps spill on the street at night |
| `src/camera.js` | The hand behind the camera: unsteady hand, swing and lean in turns, dolly zoom when speeding up and braking (off by default, slider in the panel) |
| `src/sound.js` | Web Audio mix for the engine, tyres, brakes, weather, footsteps, cafés, passing traffic, tram and bells. Starts at the first key or click. **M** turns it off |
| `src/radio.js` | The car radio: button, card with the song's name, playing only in the car |
| `scripts/radio.mjs`, `scripts/radio-songs.mjs` | Have the radio's songs made by ACE Music; their words and descriptions |
| `public/radio/` | The songs (AAC, 112 kbit/s), fetched one at a time when the radio is on |
| `src/street-sound.js` | Four voices shared by the moving train, tram wheels and flange squeal, pedestrian dodges, crossing clicks and harbour. The train and tram share the 4.4 s loop in tracks.mp3. The three reactions in startle.mp3 each occupy 0.48 s. The nearest intact pedestrian signal clicks with its walk phase, using the [Danish click pattern](https://www.retsinformation.dk/eli/lta/2023/426). Speaker locations and ship horn positions are approximations. |
| `src/traffic-sound.js` | Selects up to four nearby engines by loudness. Pitch follows the change in distance to the listener. Ordinary traffic also has one bicycle freewheel and one bell in `src/ambience.js`. Horns, alarms and sirens run separately. |
| `src/samples.js` | Makes short audio loops in memory, including separate sounds for rain on paving and the car roof |
| `src/ambience.js` | Uses the banks of the river and harbour, trees, moving gulls and cyclists to place sounds. Checks the buildings in twelve directions for reflections. Bird calls vary with weather and time of day |
| `public/sound/` | Thirteen short mono clips made with OpenAI Sound (228 KB total). Footsteps load on foot. Glass loads when the car moves, and the length of the sound depends on what broke. The first parked car alarm loads alarm.mp3, with one cut per hazard flash (see `PACE` in `src/alarm.js`). Nearby drivers react to collisions using three cuts in horn.mp3 (see `presses` in `src/sound.js`). The 19 cuts in steps.mp3 are each 0.26 seconds long. The café, water and freewheel loops include 0.2 seconds of matching sound at each end. Bird call offsets and lengths are in `src/ambience.js` |
| `src/trees.js` | Street trees: five kinds, leaves in clumps at real size, light coming through |
| `src/hedge.js` | Hedges: a core of twigs covered with leaves, in pieces |
| `src/rooms.js` | Behind the glass: rooms with depth worked out per pixel, goods and people from the picture atlas placed by chance, and glass that mirrors the street |
| `src/windowfolk.js` | The people behind the glass: walking, standing and sitting figures, drawn for every picture onto one sheet that all windows share |
| `public/goods/` | The atlas: 8 x 8 pictures of 512 px (`goods.webp`) and their outlines (`goods-mask.webp`, white = solid). Swap a cell to change what shops show; widths in metres are in `SIZES` in `src/rooms.js` |
| `scripts/extract-poses.mjs` | Reads the Mixamo clips in `data/mixamo` into `public/people/poses.bin` |
| `scripts/settle.js` | Development only: goes to a place and waits until everything there is loaded |
| `scripts/gpu-mem.js` | Development only: adds up the graphics memory the game asks for |
| `scripts/pose-look.js`, `scripts/drive-look.js` | Development only: the eight people in a row with one pose after another; the car at speed, or any car of the traffic from close by |
| `scripts/webkit.swift` | Development only: opens the game in the Mac's own WebKit, as an iPad would, with errors, memory and a picture |
| `scripts/bake-goods.js` | Development only: models the goods in 3D, lights them and renders the atlas. Mannequins and guests are Rocketbox people; `bake([48, 49])` renders just those cells again and keeps the rest |
| `src/roofs.js` | Skylights, solar panels, vaults, walkways and glazed courts on the large roofs, measured on an aerial photo |
| `scripts/roofs.json` | Roof type of each house (tile, copper, or a grey tone), read from the aerial photo |
| `scripts/compare.js` | Development only: shows the game from above beside the aerial photo in `data/orto`. The photo is reference and is never part of the game or its build |
| `scripts/film.mjs`, `scripts/film/` | Films the Tour as an MP4 (`npm run film`, macOS): `page.js` runs in the game, `encode.swift` is the encoder |
| `scripts/tour-check.js` | Development only, in the browser console: what a flown clip of the Tour would touch, and the clearest line along a street |
| `scripts/fetch-orto.py` | Development only: downloads missing aerial photo tiles; needs a personal Datafordeler key in `.env.local` |
| `scripts/read-photo.js`, `scripts/crowns.json`, `courts.json`, `shrubs.json` | Development only: reads roof colours, tree crowns, courtyard paving and garden shrubs from the photo; the answers are used by `npm run data` |
| `scripts/roof-kinds.js` | Development only: first guess at roof kinds from the photo |
| `src/gamleby.js`, `src/west.js` | Den Gamle By: a table of its houses and how half timber is drawn; and the greenhouses, mill, pavilion, old cars, flags, hedges and walls |
| `src/moentmester.js` | Møntmestergården from outside |
| `src/graves.js` | Nordre Kirkegård: hedges, headstones, flowers, cypresses and spruces |
| `scripts/tour-performance.js` | Development only: frame times and waits for each clip of the Tour |
| `scripts/look.js` | Development only: pictures from chosen places, side by side |
| `scripts/church-look.js`, `scripts/aros-look.js` | Development only: stand anywhere inside the cathedral or ARoS |
| `scripts/hall-look.js`, `scripts/hall-walk.js` | Development only: stand anywhere in the rooms of `halls.js`; walk through all their doors and Salling's lift |
| `scripts/aros-walk.js` | Development only: walks through ARoS by itself to test doors, stairs and floors |
| `src/uni.js`, `scripts/terrain.mjs` | The university: Aula, grass theatre, Bogtårnet, Søauditorierne, lakes; and the hills under Øgaderne and the park |
| `src/wind.js` | One shared wind with gusts: trees, flags, awnings, water, rain and loose leaves |
| `src/cloth.js`, `src/pennants.js` | Bunting and banners: cloth worked out point by point, and how it hangs from its cords |
| `src/plants.js` | Leafy plants and flowers for tubs and boxes |
| `src/spill.js` | The light of shops and lamps on the ground at night, drawn once by a worker |
| `src/skyline.js` | Small things on the roofs: chimney pots, aerials, vents, roof windows, chimney smoke |
| `src/ironwork.js` | Manhole covers, cable plates, valve caps and drains: where they lie, and how they look |
| `src/paving.js` | Which way the slabs and setts of a pavement lie: along the street |
| `src/arrows.js` | The shapes of the turn arrows painted in the lanes |
| `src/repairs.js` | Patches, trenches, sunken setts, skid marks and holes, which the car also feels, and the wear along the lanes |
| `src/wet.js` | Spray behind cars, and lamps smeared across wet asphalt |
| `src/birds.js` | Pigeons and gulls that fly up when somebody comes close |
| `src/main.js` | light, driving, camera, HUD |
| `test/game.test.mjs` | `npm test`: checks that need no browser, run before each publication |
