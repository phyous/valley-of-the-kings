#!/bin/bash
set -eu
# Run in work/ext, against Poly Haven 2k JPEG texture sets in hires/
# Pack tangent-space relief into RG, luminance with ambient occlusion into B.
out=../../public/valley
for f in cliff_side rock_face_03 dry_ground_rocks gravelly_sand sandstone_cracks; do
  size=2048
  magick hires/${f}_diff.jpg -colorspace gray -auto-level -contrast-stretch 0.4%x0.4% -level -12%,117% \
    \( hires/${f}_ao.jpg -colorspace gray -level +0%,100% +level 28%,100% \) -compose Multiply -composite -resize ${size}x${size} val.png
  magick hires/${f}_nor_gl.jpg -resize ${size}x${size} -channel RG -separate +channel val.png -set colorspace sRGB -combine -define webp:method=5 -quality 93 "$out/$f.webp"
done
magick hires/white_sandstone_bricks_diff.jpg -resize 2048x -quality 92 "$out/blocks.webp"
magick sky/qwantani_sunset_puresky.jpg -resize 4096x2048 -crop 4096x1024+0+0 +repage -quality 90 "$out/sky.webp"
# Small first frame for mobile networks. Full maps stream at the gate.
mkdir -p "$out/start"
for f in cliff_side rock_face_03 dry_ground_rocks gravelly_sand sandstone_cracks blocks; do
  magick "$out/$f.webp" -resize 768x768 -quality 85 "$out/start/$f.webp"
done
