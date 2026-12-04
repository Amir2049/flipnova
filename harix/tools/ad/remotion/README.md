# The game's ads in Remotion

Vertical 1080x1920 ads from real gameplay: kinetic Arabic text (Changa), punch zoom + shake + flash on the shot,
the mark built brick by brick on the end card, music from `harix/tools/ad/beat.py` (our own Maqsoum beat).

Footage: zocram engine with `"ad_scenario" "1v1"` (or counter / edge) in the config - the engine places the
situation at kick-off and plays it out; the goal replay gives the close-ups. See harix/engine/patches/zocram-headless.patch.

    npm install
    # public/: Changa-AFC.ttf, mark_*.png, asphalt.jpg, beat_*.wav, the footage mp4
    npx remotion render src/index.ts B-question out/B-question.mp4 --browser-executable=<chrome>

Remotion is free for individuals and companies of up to 3 people (remotion.dev/license).
