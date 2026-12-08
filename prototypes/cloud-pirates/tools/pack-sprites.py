# PROTOTYPE - NOT FOR PRODUCTION
# Packs assets/*.png sprites into assets/sprites.js as WebP data URLs, so the game draws them
# without tainting its canvas when opened from a file. Run: python3 tools/pack-sprites.py
import base64, io, os, sys
from PIL import Image
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
names = ['mouse', 'squirrel', 'armadillo', 'walrus', 'ray', 'admiral', 'bot', 'marine', 'golem', 'ship', 'whale', 'wood_long', 'wood_box', 'iron_box', 'iron_long', 'ice_box', 'ice_long', 'sky']
out = ['// PROTOTYPE - NOT FOR PRODUCTION', '// Made by tools/pack-sprites.py from assets/*.png: do not edit by hand.', 'window.SPRITES = {']
for n in names:
    b = io.BytesIO(); Image.open(os.path.join(here, 'assets', n + ('.jpg' if n == 'sky' else '.png'))).save(b, 'WEBP', quality=88, method=6)
    out.append(f"  {n}: 'data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}',")
out.append('};')
open(os.path.join(here, 'assets', 'sprites.js'), 'w').write('\n'.join(out) + '\n')
print('sprites.js', os.path.getsize(os.path.join(here, 'assets', 'sprites.js')))
