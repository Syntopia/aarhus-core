#!/bin/sh
# Downloads Aarhus Kommune's 2006 3D building model (CC0, 50 MB) from Open Data DK.
set -e
cd "$(dirname "$0")/.."
mkdir -p data/model2006
curl -fsSL -m 300 -o data/model2006/bygninger.tmp "https://admin.opendata.dk/dataset/7812d708-0e52-41a8-8627-536a01fc2480/resource/199818c8-9a2a-41c2-8798-fee81230debe/download/3d-bymodel-bygninger-2006.dwg"
mv data/model2006/bygninger.tmp data/model2006/bygninger.dwg
ls -la data/model2006/bygninger.dwg
