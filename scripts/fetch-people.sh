#!/bin/sh
# Microsoft Rocketbox avatars and motion clips (MIT, (c) 2020 Microsoft).
cd "$(dirname "$0")/.."; mkdir -p data/people public/people
R=https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master
curl -sSf -m 30 "$R/LICENSE.md" -o public/people/LICENSE.md
one() {
  p="$R/Assets/Avatars/Adults/$1"
  curl -sSf -m 60 "$p/Export/$1.fbx" -o "data/people/$1.fbx"
  for k in body head; do
    curl -sSf -m 100 "$p/Textures/$2_${k}_color.tga" -o "data/people/$1-$k.tga" && sips -s format jpeg -s formatOptions 82 -Z 1024 "data/people/$1-$k.tga" --out "data/people/$1-$k.jpg" >/dev/null
  done
  curl -sSf -m 100 "$p/Textures/$2_opacity_color.tga" -o "data/people/$1-hair.tga" && sips -s format png -Z 512 "data/people/$1-hair.tga" --out "data/people/$1-hair.png" >/dev/null
}
clip() { curl -sSf -m 60 "$R/${2:-Assets/Animations/all_animations_max_motextr_xy}/$1.max.fbx" -o "data/people/$1.fbx"; }
one Female_Adult_01 f001 & one Female_Adult_03 f003 & one Female_Adult_08 f008 & one Female_Adult_12 f012 & wait
one Male_Adult_01 m002 & one Male_Adult_05 m009 & one Male_Adult_08 m014 & one Male_Adult_16 m019 & wait
clip f_walk_neutral_01 & clip m_walk_neutral_01 & clip f_sit_chair_gestic_shrug_01 Assets/Animations/all_animations_max_motextr_static & clip m_sit_chair_gestic_shrug_01 Assets/Animations/all_animations_max_motextr_static & wait
node scripts/pack.mjs # needs cwebp
