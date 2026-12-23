#!/bin/sh
# The armchair and the plant in the office: Poly Haven glTF folders in assets/ph go in, public/fast/<name>.glb comes out.
set -e; cd "$(dirname "$0")/.."; T="npx --yes @gltf-transform/cli@4.5.1"
for n in modern_arm_chair_01 potted_plant_02; do $T optimize "assets/ph/$n/$n.gltf" "public/fast/$n.glb" --compress meshopt --texture-compress webp --texture-size 512 --simplify true --simplify-ratio 0.25 --simplify-error 0.004; done
ls -l public/fast
