#!/bin/sh
# Packs the characters and props for the web: public/characters/*.glb and public/props.glb go in, public/fast/*.glb comes out at well under half the size.
# Run it again after changing a model. The originals stay as they are, for Blender and for anybody who wants to reuse them.
set -e; cd "$(dirname "$0")/.."; mkdir -p public/fast; T="npx --yes @gltf-transform/cli@4.5.1"; W=$(mktemp -d)
for f in public/characters/*.glb public/props.glb; do n=$(basename "$f"); $T resample "$f" "$W/1$n"; $T webp "$W/1$n" "$W/2$n" --quality 88; $T meshopt "$W/2$n" "public/fast/$n" --level medium; done
ls -l public/fast
