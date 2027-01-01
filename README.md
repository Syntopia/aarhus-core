# Aarhus Core

![A red car in front of the cathedral on Store Torv, evening, wet setts](docs/screenshot.jpg)

![Where the game starts: the car at Banegårdspladsen, looking down Park Allé to the town hall](docs/start.jpg)

| | |
|---|---|
| ![The railway station at night](docs/station-night.jpg) | ![The cathedral at night, floodlit](docs/cathedral-night.jpg) |

A small, lightweight model of Aarhus that runs in the browser. Drive, walk or fly through the old town, Aarhus Ø, Øgaderne, Trøjborg, the university park, Den Gamle By, the botanical garden, the railway station and the harbour, and on through the suburbs out past Ringvejen and west to Gellerupparken.

**[Open it](https://syntopia.github.io/aarhus-core/)**: about 13 MB to download at the start, and it starts in seconds. The suburbs are fetched as you come near them, 29 MB if you visit them all. Best on a computer with a keyboard and a graphics card; phones and tablets get touch controls and lighter graphics.

Nearly everything is procedural. Streets, house outlines, heights, house numbers and traffic lights come from open data; brick, windows, roofs, shops, weather, light, most sounds and traffic are made by code. Small clips of birds, water, bicycle freewheels and café chatter load as you approach them. Footsteps load when you walk. Nearby buildings shape the echoes you hear. Landmarks such as ARoS, Dokk1 and the cathedral are modelled in code by hand. It is not an exact copy: many details are placed by rule.

## Run it

```
npm install
npm run dev
```

Press **G** and use **Characters** to switch between **Procedural** (default) and **Original**. Procedural mode generates a distinct appearance for each pedestrian, cyclist and visitor. The setting is saved in this browser.

Open [Figure studio](people.html) at `/people.html` on the dev server to compare two parametric pedestrians on the same animation. The [studio guide](docs/FIGURES.md) covers the controls, the character files and the mesh generator.

Press **L** for **I feel lucky** to fly to a random hand-modelled building. Its city guide card opens on arrival. Press **L** again or select **Næste** to visit another building. For a particular place, open the map with **P**, select **City guide** and choose **Flyv derhen** on its card. Indoor artworks open on foot. **I** toggles nearby landmark labels.

The city guide starts in Danish. Choose **English** or **Dansk** on a card, or **EN** or **DA** on the guide map. Your browser remembers the language for cards, labels and map results. Search accepts names in either language.

For slower graphics cards, append `?quality=low` to the game URL to start directly on Low. Or press **G**, select **Low** and reload when prompted. Low uses simpler surfaces and a shorter view at street level. It starts at up to 1× resolution and can drop to 0.5× to keep up. During the tour, Low applies automatic resolution changes between clips. Turn off **Auto resolution** to use a fixed resolution.

On desktop, click **FPS** or press **F** to cycle between a single line, the full frame rate graph and off. Click the line to toggle the graph. The purple **Shaders** dots mark WebGL compilation requests. Hover over a dot to see how many requests were made. Their timing shows when the game submitted the work. The graphics driver may finish later.

Click the gear or press **G** to open Graphics. Switching presets shows the current step and elapsed time until the first frame is ready. On supported browsers the shader counter includes only new programs. Use **Reload to apply detail changes** when prompted to finish changing texture detail.

Changing picture settings selects **Custom**. Pick **Low**, **Standard** or **High** to restore that preset, or **Custom** to return to the last edited picture. The graphics panel shows the active card, estimated GPU memory, JavaScript heap (when available) and geometry memory. These figures can overlap. Memory sampling runs only while the panel is visible.

Everything the game needs is in the repository. Raw sources are not: [data/README.md](data/README.md) says where they came from and how to rebuild the map. [docs/FILES.md](docs/FILES.md) explains the code, [AGENTS.md](AGENTS.md) how it is made. Every push to `main` publishes the site.

## Licence and credits

The code is [MIT](LICENSE). Data and people have their own licences:

- Map: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. The map data in `public/data` is available under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- Heights: Aarhus Kommune, 3D-bymodel 2006, CC0. The terrain of the outer town: [Mapterhorn](https://mapterhorn.com), CC BY 4.0, made from Danmarks Højdemodel, © Klimadatastyrelsen.
- Roof colours, trees and courtyards: read from the GeoDanmark orthophoto, Klimadatastyrelsen. The photo is not included.
- About 40 facade colours: read from [Panoramax](https://panoramax.fr) street photos, CC BY-SA 4.0. No photo is included.
- The two railway bridges over Spanien: modelled by hand after street photos on [Mapillary](https://www.mapillary.com) by peterleth, CC BY-SA 4.0. No photo is included.
- Smykkeskrinet, Retten i Aarhus, Ceres Panorama, Scandinavian Center, Badeanstalten Spanien, Vor Frue Kloster with its church, and Aarhus Brandstation: modelled by hand after photos on [Wikimedia Commons](https://commons.wikimedia.org) by Gardar Rurak, Beethoven9, RhinoMind, Frans Drewniak, Colin, Leif Jørgensen, Thomas Dahlstrøm Nielsen, Mikkel Houmøller, OxygØz, Ciara Ní Riain, Fugit hora, Nico-dk, Jimmy Baikovicius, Rüdiger Stehn and Villy Fink Isaksen, CC BY 4.0 and CC BY-SA 2.0, 3.0 and 4.0, and on Mapillary by beer119 and tryl, CC BY-SA 4.0. No photo is included.
- Pakhus 13, VoxHall and Atlas, Kunsthal Aarhus, Godsbanen, Turbinehallen, Jægergården, Samsøgades Skole, Naturhistorisk Museum and Steno Museet, Klostervangen, Langenæs, Sankt Markus Kirke, Aarhus Katedralskole, DGI-huset, Statsbiblioteket, Marselisborg Gymnasium and Hasle Vandtårn: modelled by hand after photos on [Wikimedia Commons](https://commons.wikimedia.org) by RhinoMind, Gardar Rurak, Villy Fink Isaksen, Hans Klysner, Ciara Ní Riain, Liberaler Humanist, Orf3us, SilleKB, Amiel2014, Kenny Arne Lang Antonsen, Claus B. Storgaard, Chell Hill, Nils Jepsen, Nico-dk and Beethoven9 (CC BY-SA), Gabriela Avram (CC BY 2.0), Hans Christian Fredberg Knudsen (CC0) and Asp, and on Mapillary by beer119, tryl, signout, mapnerd_dk, jenspeterhansen, peterleth, railorama, nico, kaartcam, mszilas and ma_rt_in, CC BY-SA 4.0. No photo is included.
- Hotel Ritz and The Mayor, the bus station, Aarhus Street Food, Rømerhus, Bestseller, Endless Connection, Østbanegården, Trøjborg Biograf, Meulengracht, Sejlsportscentret, SHiP, Viby Torv, Ringgadebroen, Blixens, Skansepalæet, Frederiksbjerg Skole, Hotel Marselis, Kulturhus Bunkeren, Jydsk Væddeløbsbane and Ole Rømer Observatoriet: modelled by hand after photos supplied for it, on [Wikimedia Commons](https://commons.wikimedia.org) by Leif Jørgensen, RhinoMind, Gardar Rurak, Ciara Ní Riain, Fugit hora, Mikkel Houmøller, Kenny Arne Lang Antonsen, Rasmus Laursen, Nils Jepsen, Olebus, Villy Fink Isaksen and Beethoven9 (CC BY-SA 3.0 and 4.0), Tanya Dedyukhina, Jens Cederskjold and jonnilaumann (CC BY 3.0), De naturvidenskabelige museer i Aarhus (CC BY 4.0) and Åårhuscity, and on Mapillary by beer119, tryl, jenspeterhansen, nico, peterleth, JacobRosendalKristensen, mszilas, signout, stokrenden, mvl and fod, CC BY-SA 4.0. No photo is included.
- The car park behind Prismet and eight filling stations: after photos on Mapillary by tryl, mapnerd_dk, mszilas, nico, jan_solem, petermains and zpon, CC BY-SA 4.0. No photo is included.
- Volume Village: modelled by hand after photos supplied for it and on Mapillary by tryl, mapnerd_dk, mszilas and beer119, CC BY-SA 4.0. No photo is included.
- Colours and light were judged against street photos on Mapillary by beer119, tryl and mapnerd_dk, CC BY-SA 4.0. No photo is included.
- Systematic, BaseCamp, Salling, Læssøesgades Skole, Havnebadet, Regina, DMJX, Grundfos Kollegiet, Vesterbro Torv, Sports- og Kulturcampus, Havnens Perle, Mølleparken, Hipsterhøjen, Træskibshavnen, Åbyhøj Kirke, Aarhus Skøjtehal, VIA Campus C, Djurslands Bank Arena, Stakladen and Elvirasminde: modelled by hand after photos supplied for it and photos on [Wikimedia Commons](https://commons.wikimedia.org) by RhinoMind, Villy Fink Isaksen, Ciara Ní Riain, Mikkel Houmøller, Gardar Rurak, Fugit hora, Kenny Arne Lang Antonsen, LinguineFusilli, Thomas Dahlstrøm Nielsen, Christian Alexander Tietgen, Leif Jørgensen, Nils Jepsen, Carsten Wiehe, Sten Porse, Bjørnhaug and Doug Kerr, CC BY 2.5 and 4.0, CC BY-SA 2.0, 3.0 and 4.0, and GFDL. No photo is included.
- Hotel Atlantic, Pressejernet, Trøjborg Centret, Frederiks Plads, Æggepakkeriet, Jægergårdsgade, Charlottehøj, Sankt Knuds Torv, Postpalæet, Teatret Gruppe 38, Generationernes Hus, Pakhusene, Klostertorvet, Ceres Plaza, Godsbanekollegiet, Sankt Nikolaj Kirke, Åbyhøj Torv, Aarhus Arrest, Nordre Kapel and Tangkrogen: modelled by hand after photos supplied for it, among them open ones by Anita Strømberg Kimborg, Fugit hora, Gardar Rurak, Insights Unspoken, Jens Cederskjold, Kenny Arne Lang Antonsen, Leif Jørgensen, Nico-dk, Nico-dk / Nils Jepsen, Orf3us, Rasmus Laursen at da.wikipedia, RhinoMind, Tanya Dedyukhina, Thomas Dahlstrøm Nielsen, Toxophilus, Villy Fink Isaksen, efghf (CC BY 3.0 and 4.0, CC BY-SA 2.0, 3.0 and 4.0, and public domain). No photo is included.
- Møllestien, Øst for Paradis, Mediehuset, Havnehusene, Det Store Havnehus, Centralværkstedet, Brobjergskolen, Knudrisgade, Mejlen, Trods Katholm, Mengel, Jyske Bank, Skou-bygningen, Aarhus Amtssygehus, Langenæs Kirke, Vestervang, MarselisborgCentret, Helligåndskirken, Fredenskirken and Store Kapel: modelled by hand after photos by Anders Sune Berg, Asp at da.wikipedia, Beethoven9, Christina Lund, Ciara Ní Riain, FrDr, Fugit hora, Gardar Rurak, Gerd Fahrenhorst, Hubertus45, Kenny Arne Lang Antonsen, ambercon.dk, arkitekturbilleder.dk, comwell.com, cubo.dk, delinde.dk, eplusn.dk, hai.dk, langenaeskirken.dk, mengel.nu, nordstern.dk, sweco.dk, Kim Bruhn, Laketown, Martin Schubert, Massimo Frasson from Italia, Mikkel Houmøller, Møllestien, Nico-dk / Nils Jepsen, Ole Nielsen, Orwell123, RhinoMind, Sandra Gonon, Sweco, Tanya Dedyukhina, Thomas Hauerslev, Tina Svane, User:Comtedelmar, Villy Fink Isaksen, VisitAarhus, Øst for Paradis (CC BY 3.0, CC BY 4.0, CC BY-SA 2.0, CC BY-SA 3.0, CC BY-SA 4.0, CC0, and some without an open licence, Public domain). Reference only; no picture is shipped.
- Mejlborg, Toldboden, Europahuset, Ridehuset, the police station, Sankt Pauls Kirke and Sankt Johannes Kirke: modelled by hand after photos on [Wikimedia Commons](https://commons.wikimedia.org) by RhinoMind, Gardar Rurak, Villy Fink Isaksen, Kenny Arne Lang Antonsen, Stan Shebs and Carsten Wiehe, CC BY-SA 3.0 and 4.0, and on Mapillary by beer119, tryl, peterleth, jenspeterhansen and railorama, CC BY-SA 4.0. No photo is included.
- People: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT ([licence](public/people/LICENSE.md)). Their poses when they stand, talk and phone: read from [Mixamo](https://www.mixamo.com) clips, © Adobe; the clips are not included.
- Songs on the car radio: written for the game and made with [ACE Music](https://acemusic.ai) (ACE Music v1 Flash). They are computer-made; no real singer is heard or imitated.
- Drawn with [three.js](https://threejs.org), MIT. Physics by [Rapier](https://rapier.rs), Apache 2.0.
