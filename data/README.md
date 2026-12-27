# Where the data came from

This folder is not in the repository. The game does not need it: everything it loads is in `public/`.

| Here | From | How we got it |
|---|---|---|
| `osm*.json`, 66 MB | OpenStreetMap, ODbL | Overpass API: `npm run fetch` |
| `model2006/`, 62 MB | Aarhus Kommune, 3D-bymodel 2006, CC0 | `npm run heights` downloads the DWG from opendata.dk and takes out the faces and wall feet |
| `osm-ring-*.json` | OpenStreetMap, ODbL | The outer town in 45 boxes: `npm run fetch osm-ring` (`MISSING=1` fetches only what is not there). Ours came from a mirror, `https://maps.mail.ru/osm/tools/overpass`, on 27 December 2026 between 15:00 and 15:15 UTC (seven more later that day). The westernmost box (`osm-ringW0`, `osm-ringaddr-W`, by the rowing stadium) came from Overpass itself, data as of 2026-12-27T19:24:21Z |
| `terrain/`, 4 MB | Mapterhorn, CC BY 4.0 (Danmarks Højdemodel, © Klimadatastyrelsen) | `npm run terrain` (macOS, uses `sips`) |
| `wards/`, 21 MB | made by `scripts/outer.mjs` | What each outer tile was last built from, so that only changed ones are built again. Can be deleted |
| `people/`, 318 MB | Microsoft Rocketbox, MIT | `sh scripts/fetch-people.sh` (macOS, needs `cwebp`) |
| `mixamo/`, 19 MB | [Mixamo](https://www.mixamo.com) (Adobe), motion clips | Sign in there and download these as FBX, without skin: Breathing Idle, Neutral Idle, Happy Idle, Sad Idle, Talking (two different ones, the second as `Talking (1).fbx`), Standing Arguing, Telling A Secret, Yelling, Talking On Phone, Listening To Music, Sitting Talking. Then `node scripts/extract-poses.mjs` |
| `orto/`, 34 MB | GeoDanmark spring orthophoto, 12.5 cm | `python3 scripts/fetch-orto.py`, with a free personal key from datafordeler.dk in `.env.local`. Reference only, never part of the game |

`npm run data` then writes `public/data`: first the inner town, then the outer one (`npm run outer` does only that).

OpenStreetMap changes every day. To get exactly the map we used, ask for it as it was:

```
DATE=2026-12-24T00:25:08Z npm run fetch osm
DATE=2026-12-25T00:21:21Z npm run fetch osm-oe
DATE=2026-12-25T01:52:51Z npm run fetch osm-uni
DATE=2026-12-25T13:05:17Z npm run fetch osm-west
DATE=2026-12-25T14:36:48Z npm run fetch osm-addr
DATE=2026-12-25T17:52:50Z npm run fetch osm-south
DATE=2026-12-25T17:44:44Z npm run fetch osm-addr-south
DATE=2026-12-25T21:23:36Z npm run fetch osm-bus
```

## In the repository, because it cannot simply be fetched again

- `public/data`: the finished map, built from all of the above.
- `public/goods`: pictures of shop goods, rendered from our own models and Rocketbox people with `scripts/bake-goods.js`.
- `public/people`: Rocketbox people, made small for the web. Could be fetched again, but the website needs them.
- `scripts/*.json`: roof colours, trees, courtyards and shrubs read from the orthophoto, and facade colours read by eye from Panoramax street photos (the photo ids are in the file).
