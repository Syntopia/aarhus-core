#!/bin/sh
# Downloads the OpenStreetMap extract for the prototype area (ODbL, © OpenStreetMap contributors).
set -e
ONLY="$1"
# the map as it was at a given time: DATE=2026-12-25T14:00:00Z npm run fetch osm-addr. The dates of our extracts are in data/README.md
if [ -n "$DATE" ]; then AT="[date:\"$DATE\"]"; else AT=""; fi
cd "$(dirname "$0")/.."
# five extracts of the map, the addresses and the bus lines last: the old town, the harbour front with Aarhus Ø, Øgaderne with the university, Den Gamle By with the Botanical Garden, and the south with the railway station, Godsbanen and the harbour. Name one to fetch only that: fetch-osm.sh osm-uni
fetch() {
BBOX="$1"; FILE="data/$2.json"; if [ -n "$ONLY" ] && [ "$ONLY" != "$2" ]; then return 0; fi
Q="[out:json][timeout:60]$AT[bbox:$BBOX];(nwr[building];nwr[\"building:part\"];way[highway];nwr[\"area:highway\"];nwr[natural];way[waterway];nwr[landuse];nwr[leisure];nwr[place=square];way[railway];way[barrier];node[highway];node[amenity];node[shop];node[tourism];node[office];node[barrier];nwr[man_made];way[amenity];);out geom;"
if [ -n "$BUS" ]; then Q="[out:json][timeout:60]$AT[bbox:$BBOX];rel[type=route][route=bus];out body;"; fi
if [ -n "$ADDR" ]; then Q="[out:json][timeout:60]$AT[bbox:$BBOX];nwr[\"addr:housenumber\"];out center tags;"; fi
for host in https://overpass-api.de https://overpass.private.coffee https://overpass-api.de; do
  if curl -sS -m 80 -A "city-prototype/0.1" --data-urlencode "data=$Q" "$host/api/interpreter" -o "$FILE.tmp" && head -c1 "$FILE.tmp" | grep -q '{'; then
    mv "$FILE.tmp" "$FILE"; ls -la "$FILE"; return 0
  fi
  echo "$host busy, trying next"; sleep 5
done
return 1
}
fetch 56.1508,10.1975,56.1592,10.2165 osm
fetch 56.1576,10.2060,56.1730,10.2375 osm-oe
fetch 56.1575,10.1930,56.1745,10.2170 osm-uni
fetch 56.1545,10.1820,56.1655,10.2000 osm-west
fetch 56.1470,10.1815,56.1580,10.2270 osm-south
ADDR=1 fetch 56.1508,10.1820,56.1745,10.2375 osm-addr # house numbers and their streets, for the plates on the walls
ADDR=1 fetch 56.1470,10.1815,56.1566,10.2270 osm-addr-south
BUS=1 fetch 56.1420,10.1800,56.1780,10.2350 osm-bus # the bus lines and which streets they follow
