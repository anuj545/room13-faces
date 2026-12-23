#!/bin/sh
# The newer furniture: Poly Haven glTF folders in assets/ph go in, public/fast/<name>.glb comes out.
set -e; cd "$(dirname "$0")/.."; T="npx --yes @gltf-transform/cli@4.5.1"
pack() { $T optimize "assets/ph/$1/$1.gltf" "public/fast/$1.glb" --compress meshopt --texture-compress webp --texture-size 512 --simplify true --simplify-ratio "$2" --simplify-error 0.004; }
for n in modern_arm_chair_01 potted_plant_02 wicker_basket_01 modern_wooden_cabinet; do pack $n 0.25; done
for n in coffee_table_round_01 side_table_01 steel_frame_shelves_02 multi_cleaner_5_litre plastic_crate_02; do pack $n 0.7; done
