#!/bin/bash
set -eu
# Run in work/ext, against Poly Haven 2k JPEG texture sets in hires/
# Pack tangent-space relief into RG, luminance with ambient occlusion into B.
out=../../public/valley
for f in cliff_side rock_face_03 dry_ground_rocks gravelly_sand; do
  size=1024
  if [[ "$f" == cliff_side || "$f" == dry_ground_rocks ]]; then size=1536; fi
  magick hires/${f}_diff.jpg -colorspace gray -auto-level -contrast-stretch 0.4%x0.4% -level -12%,117% \
    \( hires/${f}_ao.jpg -colorspace gray -level +0%,100% +level 28%,100% \) -compose Multiply -composite -resize ${size}x${size} val.png
  magick hires/${f}_nor_gl.jpg -resize ${size}x${size} -channel RG -separate +channel val.png -set colorspace sRGB -combine -define webp:method=5 -quality 90 "$out/$f.webp"
done
magick hires/white_sandstone_bricks_diff.jpg -resize 1024x -quality 88 "$out/blocks.webp"
magick sky/qwantani_sunset_puresky.jpg -resize 4096x2048 -crop 4096x1024+0+0 +repage -quality 90 "$out/sky.webp"
