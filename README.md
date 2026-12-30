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
- Mejlborg, Toldboden, Europahuset, Ridehuset, the police station, Sankt Pauls Kirke and Sankt Johannes Kirke: modelled by hand after photos on [Wikimedia Commons](https://commons.wikimedia.org) by RhinoMind, Gardar Rurak, Villy Fink Isaksen, Kenny Arne Lang Antonsen, Stan Shebs and Carsten Wiehe, CC BY-SA 3.0 and 4.0, and on Mapillary by beer119, tryl, peterleth, jenspeterhansen and railorama, CC BY-SA 4.0. No photo is included.
- People: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT ([licence](public/people/LICENSE.md)). Their poses when they stand, talk and phone: read from [Mixamo](https://www.mixamo.com) clips, © Adobe; the clips are not included.
- Songs on the car radio: written for the game and made with [ACE Music](https://acemusic.ai) (ACE Music v1 Flash). They are computer-made; no real singer is heard or imitated.
- Drawn with [three.js](https://threejs.org), MIT. Physics by [Rapier](https://rapier.rs), Apache 2.0.
