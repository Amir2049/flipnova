#!/bin/bash
# bash tools/plates.sh NAME : the two pictures of out/plate/NAME_{cold,warm}.png -> models/*.webp, as the game reads them
cd "$(dirname "$0")/.."; for k in cold warm; do python3 -c "
from PIL import Image; import sys
Image.open('out/plate/$1_$k.png').convert('RGB').save('models/$1_$k.webp', quality=${Q:-93}, method=6)"; done; ls -la models
