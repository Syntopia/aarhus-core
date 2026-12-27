#!/bin/sh
# Downloads the OpenStreetMap extract for the prototype area (ODbL, © OpenStreetMap contributors).
set -e
BUS=""; ADDR=""; SMALL="" # set in a pair of brackets, or sh keeps them for every fetch after it
ONLY="$1"
# the map as it was at a given time: DATE=2026-12-25T14:00:00Z npm run fetch osm-addr. The dates of our extracts are in data/README.md
if [ -n "$DATE" ]; then AT="[date:\"$DATE\"]"; else AT=""; fi
cd "$(dirname "$0")/.."
# five extracts of the map, the addresses and the bus lines last: the old town, the harbour front with Aarhus Ø, Øgaderne with the university, Den Gamle By with the Botanical Garden, and the south with the railway station, Godsbanen and the harbour. Name one to fetch only that: fetch-osm.sh osm-uni
fetch() {
BBOX="$1"; FILE="data/$2.json"; case "$2" in "$ONLY"*) ;; *) return 0;; esac; if [ -n "$MISSING" ] && [ -s "$FILE" ]; then return 0; fi
Q="[out:json][timeout:${WAIT:-90}]$SMALL$AT[bbox:$BBOX];(nwr[building];nwr[\"building:part\"];way[highway];nwr[\"area:highway\"];nwr[natural];way[waterway];nwr[landuse];nwr[leisure];nwr[place=square];way[railway];way[barrier];node[highway];node[amenity];node[shop];node[tourism];node[office];node[barrier];nwr[man_made];way[amenity];);out geom;"
if [ -n "$BUS" ]; then Q="[out:json][timeout:${WAIT:-90}]$SMALL$AT[bbox:$BBOX];rel[type=route][route=bus];out body;"; fi
if [ -n "$ADDR" ]; then Q="[out:json][timeout:${WAIT:-90}]$SMALL$AT[bbox:$BBOX];nwr[\"addr:housenumber\"];out center tags;"; fi
for host in ${HOST:-https://overpass-api.de https://overpass.private.coffee}; do # HOST=https://… asks another server; these are shared by everybody, so fetch only what is missing
  if curl -sS -m 110 -A "city-prototype/0.1" --data-urlencode "data=$Q" "$host/api/interpreter" -o "$FILE.tmp" && head -c1 "$FILE.tmp" | grep -q '{'; then
    mv "$FILE.tmp" "$FILE"; ls -la "$FILE"; return 0
  fi
  echo "$host busy, trying next"; sleep 12
done
return 1
}
fetch 56.1508,10.1975,56.1592,10.2165 osm
fetch 56.1576,10.2060,56.1730,10.2375 osm-oe
fetch 56.1575,10.1930,56.1745,10.2170 osm-uni
fetch 56.1545,10.1820,56.1655,10.2000 osm-west
fetch 56.1470,10.1815,56.1580,10.2270 osm-south
(ADDR=1; fetch 56.1508,10.1820,56.1745,10.2375 osm-addr) # house numbers and their streets, for the plates on the walls
(ADDR=1; fetch 56.1470,10.1815,56.1566,10.2270 osm-addr-south)
(BUS=1; fetch 56.1420,10.1800,56.1780,10.2350 osm-bus) # the bus lines and which streets they follow
# the outer town, in boxes of about 1.6 km: out to Ringvejen, and west to Gellerupparken (w = column, 0 the westernmost). "fetch-osm.sh osm-ring" fetches them all, MISSING=1 only those that are not there yet
lat() { case $1 in 0) echo 56.1280;; 1) echo 56.1420;; 2) echo 56.1560;; 3) echo 56.1700;; 4) echo 56.1870;; esac; }
lon() { case $1 in 0) echo 10.1120;; 1) echo 10.1350;; 2) echo 10.1600;; 3) echo 10.1830;; 4) echo 10.2080;; 5) echo 10.2330;; esac; }
LEFT=0; SMALL='[maxsize:120000000]'
# south along the shore to Moesgård Strand (the palace, the memorial park, the deer park, the round bridge) and north to the university hospital
fetch 56.1130,10.1880,56.1280,10.2150 osm-ringS0 || LEFT=1
fetch 56.1130,10.2150,56.1280,10.2450 osm-ringS1 || LEFT=1
fetch 56.1000,10.1880,56.1130,10.2150 osm-ringS2 || LEFT=1
fetch 56.1000,10.2150,56.1130,10.2450 osm-ringS3 || LEFT=1
fetch 56.1870,10.1520,56.2010,10.1860 osm-ringN0 || LEFT=1
fetch 56.1455,10.1010,56.1535,10.1125 osm-ringW0 || LEFT=1 # the rowing stadium by Brabrand Sø
(ADDR=1; fetch 56.1000,10.1880,56.1280,10.2450 osm-ringaddr-S; fetch 56.1870,10.1520,56.2010,10.1860 osm-ringaddr-N; fetch 56.1455,10.1010,56.1535,10.1125 osm-ringaddr-W) || LEFT=1
for A in "" 1; do for r in 0 1 2 3; do for c in 0 1 2 3 4; do
  [ $c = 0 ] && { [ $r = 0 ] || [ $r = 3 ]; } && continue
  [ -n "$A" ] && N=osm-ringaddr || N=osm-ring
  (ADDR=$A; fetch "$(lat $r),$(lon $c),$(lat $((r+1))),$(lon $((c+1)))" $N-$r$c) || LEFT=1
done; done; done
exit $LEFT
