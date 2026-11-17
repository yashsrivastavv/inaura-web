#!/usr/bin/env bash
# Builds web-ready images from assets-src/ into public/images/.
# Requires ImageMagick 7 (`magick`) and `cwebp`.
#
# Source of truth:
#   assets-src/products-original/  – untouched product photos from inaura.co.in
#   assets-src/products-cutout/    – background-removed jars (rembg, isnet-general-use).
#                                    Labels are NOT altered; only the backdrop is removed.
#   assets-src/brand/              – logo + favicon from inaura.co.in
#
# Re-run after replacing any source file:  npm run images
set -euo pipefail
cd "$(dirname "$0")/.."

OUT=public/images
mkdir -p "$OUT/products" "$OUT/brand" "$OUT/details"

echo "→ product cutouts (transparent WebP, 360w + 720w)"
for f in assets-src/products-cutout/*.png; do
  slug=$(basename "$f" .png)
  for w in 360 720; do
    dst="$OUT/products/$slug-$w.webp"
    [[ -f "$dst" && "$dst" -nt "$f" ]] && continue
    magick "$f" -resize "${w}x" -strip PNG32:- | cwebp -quiet -q 84 -alpha_q 90 -m 6 -o "$dst" -- -
  done
done

echo "→ label detail crops (editorial macro shots of real labels)"
# slug:source:crop  (crop = WxH+X+Y on the 1122x1402 original)
details=(
  "turmeric:2026_08_1-8.png:620x620+250+520"
  "ashwagandha:2026_08_1-4.png:620x620+250+470"
  "giloy:2026_08_3.png:620x620+250+520"
  "probiotic:2026_08_1-10.png:640x800+240+250"
  "gymnema:2026_08_3-3.png:640x800+240+250"
  "cinnamon:2026_08_1-5.png:620x620+250+500"
)
for d in "${details[@]}"; do
  IFS=: read -r slug src crop <<<"$d"
  dst="$OUT/details/$slug.webp"
  [[ -f "$dst" ]] && continue
  magick "assets-src/products-original/$src" -crop "$crop" +repage -resize 900x -strip PNG:- | cwebp -quiet -q 82 -m 6 -o "$dst" -- -
done

echo "→ logo (recolourable alpha mask from the gold-on-white original)"
# Gold on white: the blue channel is lowest where the logo is. Invert + stretch → alpha.
magick assets-src/brand/inaura-logo-original.jpg -channel B -separate +channel -negate \
  -level 8%,55% -trim +repage "$OUT/brand/.alpha.png"
magick "$OUT/brand/.alpha.png" -fill white -colorize 100 "$OUT/brand/.white.png"
magick "$OUT/brand/.white.png" "$OUT/brand/.alpha.png" -alpha off -compose CopyOpacity -composite \
  -resize 1200x PNG32:"$OUT/brand/logo-full.png"
# Wordmark only (top 74% – drops the "Wellness from within" strap) for the navigation.
magick "$OUT/brand/logo-full.png" -gravity north -crop 100%x74%+0+0 +repage -trim +repage \
  -resize 700x PNG32:"$OUT/brand/logo-wordmark.png"
rm -f "$OUT/brand/".alpha.png "$OUT/brand/".white.png
magick assets-src/brand/favicon-192.png -resize 32x32 public/favicon-32.png
cp assets-src/brand/favicon-192.png public/apple-touch-icon.png

echo "done"; du -sh "$OUT"/*
