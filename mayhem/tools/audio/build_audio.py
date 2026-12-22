#!/usr/bin/env python3
"""
Build the game's SFX from licensed source recordings (assets_src/audio/src) with ffmpeg.

    python3 tools/audio/build_audio.py            # -> public/audio/*.ogg + public/audio/manifest.json

No music, by design. Every source file and its licence is listed in docs/AUDIO_LICENSES.md.
Each event is a list of variants; each variant is a list of layers mixed together:
    (path, dict(gain=dB, delay=ms, pitch=x, start=s, dur=s, lp=Hz, hp=Hz))
then trimmed (leading silence), cut to `maxdur`, faded out and peak-normalised to `peak` dBFS.
"""
import json, os, subprocess, sys, shutil, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "assets_src", "audio", "src")
OUT = os.path.join(ROOT, "public", "audio")


def L(path, **o):
    return (path, o)


def hits(*ns):
    return [f"qubodup_hits/hit{n:02d}.mp3.flac" for n in ns]


# ------------------------------------------------------------------ event recipes
EV = {}

# footsteps: soft Kenney steps, shortened, low-passed so they sit under everything (clay feet on grass).
# 2026-12-18: quieter, 2 voices where a step only replaces a quieter one, gone by 16 m from the action
# (fighter.js also voices them at a running cadence); measured with mizan/footsteps.mjs
EV["footstep"] = dict(volume=0.16, pitchVar=0.12, maxVoices=2, steal="quietest", range=16, minGain=0.08, maxdur=0.25,
    variants=[[L(f"kenney_rpg/footstep0{i}.ogg", lp=2600, pitch=0.9)] for i in range(10)])
# jump: cloth rustle + tiny cartoon spring
EV["jump"] = dict(volume=0.45, pitchVar=0.08, maxVoices=3, maxdur=0.45,
    variants=[[L("kenney_rpg/cloth1.ogg", gain=-2), L("qubodup_apricot/apricotjumpbounce-jump.ogg", gain=-9, pitch=1.1)],
              [L("kenney_rpg/cloth2.ogg", gain=-2), L("qubodup_apricot/apricotjumpbounce-jump.ogg", gain=-10, pitch=0.95)],
              [L("kenney_rpg/cloth3.ogg", gain=-2), L("qubodup_apricot/apricotjumpbounce-jump.ogg", gain=-10, pitch=1.2)]])
# landing: squishy clay (mud) + soft thud
EV["land"] = dict(volume=0.45, pitchVar=0.1, maxVoices=4, maxdur=0.3,     # 2026-12-18: clean thud, no mud layer
    variants=[[L("qubodup_towel/wet_towel_on_floor-0%d.flac" % t, lp=3500)] for t in (1, 2, 3, 4)])
EV["land_heavy"] = dict(volume=0.7, pitchVar=0.08, maxVoices=3, maxdur=0.55,
    variants=[[L(f"qubodup_towel/wet_towel_on_floor-{t:02d}.flac", pitch=0.85), L(f"starninjas_impact/impact.{i}.ogg", gain=-7, pitch=0.7, lp=1200)]
              for t, i in ((5, 2), (6, 5), (7, 8))])
EV["punch_swing"] = dict(volume=0.5, pitchVar=0.1, maxVoices=4, maxdur=0.3,     # real recorded swishes (artisticdude, CC0)
    variants=[[L("artisticdude_swishes/swish-%d.wav" % i, hp=250)] for i in (1, 3, 5, 6, 8, 11, 12)])
EV["punch_hit"] = dict(volume=0.8, pitchVar=0.07, maxVoices=5, maxdur=0.4,     # fighting-game punches (Snabisch), no mud
    variants=[[L("snabisch_fleshy/%s.flac" % n, pitch=p, hp=90)] for n, p in (("punch_1a", 1.0), ("punch_1b", 1.0), ("punch_alt-2a", 1.05), ("punch_alt-2b", 1.05), ("punch_1a", 1.15), ("punch_1b", 1.12))])
EV["punch_hit_heavy"] = dict(volume=0.95, pitchVar=0.05, maxVoices=3, maxdur=0.6,
    variants=[[L("snabisch_fleshy/%s.flac" % n, pitch=0.92), L("starninjas_impact/impact.%d.ogg" % i, gain=-8, pitch=0.75, lp=900)]
              for n, i in (("hammer-1a", 1), ("hammer-1b", 3), ("hammer-arm-2a", 6), ("hammer-arm-2b", 9))])
EV["grab"] = dict(volume=0.5, pitchVar=0.1, maxVoices=2, maxdur=0.35,
    variants=[[L("kenney_rpg/dropLeather.ogg", gain=-2), L("kenney_rpg/cloth4.ogg", gain=-5)], [L("kenney_rpg/clothBelt.ogg")], [L("kenney_rpg/clothBelt2.ogg")]])
EV["throw"] = dict(volume=0.6, pitchVar=0.08, maxVoices=3, maxdur=0.55,      # slower, heavier swish + cloth
    variants=[[L("artisticdude_swishes/swish-%d.wav" % i, pitch=0.72, hp=120), L("kenney_rpg/cloth%d.ogg" % c, gain=-8)] for i, c in ((9, 1), (2, 2), (13, 3))])
# bombs
EV["bomb_fuse"] = dict(volume=0.32, pitchVar=0.04, maxVoices=6, loop=True, maxdur=3.0, fade=0, fadein=0,
    variants=[[L("rubberduck_bang/fw_loop.ogg", start=3.0, dur=3.0, hp=900)]])
EV["bomb_bounce"] = dict(volume=0.55, pitchVar=0.1, maxVoices=4, maxdur=0.3,
    variants=[[L(f"rubberduck_100/plop_0{i}.ogg", gain=-2), L(f"rubberduck_100/hit_0{j}.ogg", gain=-8, lp=1800)] for i, j in ((1, 1), (2, 2), (1, 3))])
EV["explosion"] = dict(volume=1.0, pitchVar=0.07, maxVoices=4, maxdur=2.2, peak=-0.5,
    variants=[[L("baradari_explosions/explode.wav"), L("rubberduck_bang/cannon_01.ogg", gain=-6, lp=700), L("qubodup_splat/impactsplat05.mp3.flac", gain=-7, delay=40)],
              [L("baradari_explosions/explodemini.wav"), L("rubberduck_bang/bang_02.ogg", gain=-5), L("qubodup_splat/impactsplat02.mp3.flac", gain=-8, delay=30)],
              [L("baradari_explosions/explode.wav", pitch=0.85), L("rubberduck_bang/cannon_02.ogg", gain=-6, lp=700), L("rubberduck_mud/mud_20.ogg", gain=-6, pitch=0.7, delay=60)]])
# bodies
EV["body_impact"] = dict(volume=0.55, pitchVar=0.1, maxVoices=4, maxdur=0.4,
    variants=[[L(f"starninjas_impact/impact.{i}.ogg", pitch=0.85, lp=3500), L(f"qubodup_towel/wet_towel_on_floor-{t:02d}.flac", gain=-6)] for i, t in ((2, 8), (4, 9), (7, 10), (10, 11))])
EV["knockout"] = dict(volume=0.6, pitchVar=0.05, maxVoices=2, maxdur=1.4,
    variants=[[L("starninjas_ding/ding.4.ogg", gain=-3, pitch=1.4), L("starninjas_ding/ding.4.ogg", gain=-8, pitch=1.9, delay=120), L("starninjas_ding/ding.4.ogg", gain=-12, pitch=1.6, delay=260)],
              [L("starninjas_ding/ding.2.ogg", gain=-4, pitch=1.5, dur=1.0), L("starninjas_ding/ding.4.ogg", gain=-9, pitch=2.0, delay=150)]])
EV["fall_off"] = dict(volume=0.55, pitchVar=0.06, maxVoices=2, maxdur=1.3,
    variants=[[L("pyrano_whoosh/whoosh2_0.wav", pitch=0.9, start=1.0, dur=1.4, lp=2500), L("rubberduck_bfh/bfh1_falling_01.ogg", gain=-10, lp=1500, delay=300)],
              [L("pyrano_whoosh/whoosh2_0.wav", pitch=0.8, start=2.2, dur=1.4, lp=2200), L("rubberduck_bfh/bfh1_falling_02.ogg", gain=-10, lp=1500, delay=300)]])
EV["eliminated"] = dict(volume=0.75, pitchVar=0.04, maxVoices=2, maxdur=1.6,
    variants=[[L("qubodup_splat/impactsplat05.mp3.flac", pitch=0.9), L("rubberduck_100/gong_02.ogg", gain=-12, pitch=0.8, delay=80)],
              [L("qubodup_splat/impactsplat02.mp3.flac", pitch=0.85), L("rubberduck_100/gong_02.ogg", gain=-12, pitch=0.75, delay=80)]])
# crowd reacts (non-musical crowd recordings: cheers, murmur)
EV["crowd_cheer"] = dict(volume=0.45, pitchVar=0.03, maxVoices=1, maxdur=3.2, fade=900,
    variants=[[L("quendel_crowd/Gregor Quendel - Crowd Cheering Sounds - 04 - Strong cheering - II - Short.mp3", start=s, dur=3.4)] for s in (0.4, 4.5, 8.5)])
# power-ups
EV["powerup_spawn"] = dict(volume=0.45, pitchVar=0.04, maxVoices=2, maxdur=0.7,
    variants=[[L("kenney_iface/maximize_006.ogg")], [L("kenney_iface/maximize_008.ogg")]])
EV["powerup_pickup"] = dict(volume=0.55, pitchVar=0.03, maxVoices=2, maxdur=0.7,
    variants=[[L("kenney_iface/confirmation_001.ogg")], [L("kenney_iface/confirmation_002.ogg")], [L("kenney_iface/confirmation_004.ogg")]])
EV["heal"] = dict(volume=0.5, pitchVar=0.03, maxVoices=2, maxdur=0.9,
    variants=[[L("kenney_iface/glass_001.ogg"), L("kenney_iface/glass_002.ogg", gain=-5, delay=110)]])
EV["crate_hit"] = dict(volume=0.4, pitchVar=0.1, maxVoices=4, maxdur=0.4, peak=-4,
    variants=[[L(f"qubodup_wood/impactwood0{i}.mp3.flac")] for i in range(1, 8)])
EV["crate_break"] = dict(volume=0.8, pitchVar=0.06, maxVoices=3, maxdur=1.2,
    variants=[[L(f"qubodup_wood/crack0{c}.mp3.flac"), L(f"rubberduck_bfh/bfh1_wood_breaking_0{b}.ogg", gain=-4, delay=20)] for c, b in ((1, 1), (2, 2), (3, 3), (4, 4))])
EV["bounce_pad"] = dict(volume=0.6, pitchVar=0.08, maxVoices=3, maxdur=0.8,
    variants=[[L("ezduzziteh_boings/bing_01_0.mp3"), L("bart_springs/door spring - Region #1.wav", gain=-10, dur=0.6)],
              [L("ezduzziteh_boings/bing_02.mp3"), L("bart_springs/door spring - Region #2.wav", gain=-10, dur=0.6)],
              [L("ezduzziteh_boings/bung_01.mp3"), L("qubodup_apricot/apricotjumpbounce-sheepbounce2.ogg", gain=-6)]])
EV["windmill_creak"] = dict(volume=0.18, pitchVar=0.1, maxVoices=1, maxdur=1.2,
    variants=[[L(f"kenney_rpg/creak{i}.ogg", lp=1800)] for i in (1, 2, 3)])
# ambience beds (looped): distant crowd murmur and a soft breeze
EV["ambience_crowd"] = dict(volume=0.16, pitchVar=0, maxVoices=1, loop=True, maxdur=20.0, fade=0, fadein=0, stereo=True, peak=-6,
    variants=[[L("quendel_crowd/Gregor Quendel - Crowd Cheering Sounds - 10 - Ambience.mp3", start=6.0, dur=20.0, lp=5000)]])
EV["ambience_wind"] = dict(volume=0.12, pitchVar=0, maxVoices=1, loop=True, maxdur=2.8, fade=0, fadein=0, peak=-6,
    variants=[[L("sharm_breeze/wind_0.ogg", lp=3000)]])
# UI + match flow
EV["ui_click"] = dict(volume=0.5, pitchVar=0.04, maxVoices=2, maxdur=0.25, variants=[[L(f"kenney_iface/click_00{i}.ogg")] for i in (1, 2, 3)])
EV["ui_hover"] = dict(volume=0.3, pitchVar=0.05, maxVoices=2, maxdur=0.2, variants=[[L(f"kenney_iface/{n}.ogg")] for n in ("tick_001", "tick_002", "tick_004")])
EV["ui_back"] = dict(volume=0.45, pitchVar=0.04, maxVoices=1, maxdur=0.3, variants=[[L("kenney_iface/back_001.ogg")], [L("kenney_iface/back_002.ogg")]])
EV["countdown_tick"] = dict(volume=0.55, pitchVar=0.0, maxVoices=2, maxdur=0.4, variants=[[L("kenney_iface/select_002.ogg")]])
EV["round_start"] = dict(volume=0.8, pitchVar=0.0, maxVoices=1, maxdur=1.4,     # ring bell: three quick strikes
    variants=[[L("rubberduck_100/bell_01.ogg", dur=0.5), L("rubberduck_100/bell_01.ogg", dur=0.5, delay=230), L("rubberduck_100/bell_01.ogg", delay=460)]])
EV["round_win"] = dict(volume=0.6, pitchVar=0.0, maxVoices=1, maxdur=3.0, fade=1000,
    variants=[[L("rubberduck_100/bell_01.ogg", gain=-3), L("quendel_crowd/Gregor Quendel - Crowd Cheering Sounds - 04 - Strong cheering - II - Short.mp3", start=1.0, dur=3.2, gain=-2, delay=100)]])
EV["match_win"] = dict(volume=0.7, pitchVar=0.0, maxVoices=1, maxdur=5.0, fade=1800,
    variants=[[L("rubberduck_100/gong_01.ogg", gain=-4), L("quendel_crowd/Gregor Quendel - Crowd Cheering Sounds - 04 - Strong cheering - II - Short.mp3", start=0.2, dur=5.2, delay=80)]])
# mini games (2026-12-18): each gets a fitting sound instead of a pitched crate break
EV["balloon_pop"] = dict(volume=0.75, pitchVar=0.1, maxVoices=3, maxdur=0.5, variants=[[L("balloon_sounds/balloon_pop.flac")], [L("balloon_sounds/balloon_pop.flac", pitch=1.15)]])
EV["pop"] = dict(volume=0.55, pitchVar=0.12, maxVoices=4, maxdur=0.35, variants=[[L(f"megaboots_pops/pop{i}.ogg")] for i in (1, 2, 3)])
EV["gem"] = dict(volume=0.4, pitchVar=0.08, maxVoices=4, maxdur=0.5, variants=[[L(f"kenney_iface/{n}.ogg")] for n in ("glass_002", "glass_004", "pluck_001", "pluck_002")])
EV["bell"] = dict(volume=0.8, pitchVar=0.0, maxVoices=1, maxdur=1.2, variants=[[L("rubberduck_100/bell_01.ogg", dur=0.5), L("rubberduck_100/bell_01.ogg", delay=200)]])
EV["stamp"] = dict(volume=1.0, pitchVar=0.06, maxVoices=3, maxdur=0.8,
    variants=[[L(f"snabisch_fleshy/hammer-1a.flac", pitch=0.7), L("starninjas_impact/impact.%d.ogg" % i, pitch=0.6, gain=-3, lp=800), L("qubodup_towel/wet_towel_on_floor-05.flac", gain=-4, pitch=0.7)] for i in (1, 5)])
EV["splat"] = dict(volume=0.6, pitchVar=0.1, maxVoices=4, maxdur=0.5,       # wet clay splat (rubberduck slime, CC0)
    variants=[[L("rubberduck_slime/slime_%02d.ogg" % i, lp=5000)] for i in (1, 3, 4, 6, 8, 10, 12)])
EV["gulp"] = dict(volume=0.8, pitchVar=0.05, maxVoices=2, maxdur=0.9,
    variants=[[L("rubberduck_slime/slime_%02d.ogg" % i, pitch=0.6, lp=1800), L("rubberduck_slime/splash_0%d.ogg" % j, gain=-9, pitch=0.7, lp=1500)] for i, j in ((2, 1), (9, 5))])
# the ledge (ledge.js, 2026-12-22): two wet hands slapping onto clay, fingers dragging through it, a heave, a body yanked off its feet
EV["ledge_grab"] = dict(volume=0.8, pitchVar=0.07, maxVoices=3, maxdur=0.4,
    variants=[[L(f"qubodup_towel/wet_towel_on_floor-{t:02d}.flac", pitch=1.25), L(f"qubodup_towel/wet_towel_on_floor-{t + 1:02d}.flac", pitch=1.35, delay=70, gain=-3), L(f"rubberduck_mud/mud_{m:02d}.ogg", gain=-9)] for t, m in ((1, 4), (3, 9), (8, 14))])
EV["ledge_slip"] = dict(volume=0.5, pitchVar=0.12, maxVoices=3, maxdur=0.45,
    variants=[[L(f"rubberduck_mud/mud_{m:02d}.ogg", pitch=1.2, hp=200), L(f"kenney_rpg/creak{c}.ogg", gain=-10, pitch=1.5, dur=0.3)] for m, c in ((6, 1), (11, 2), (17, 3))])
EV["ledge_up"] = dict(volume=0.6, pitchVar=0.08, maxVoices=2, maxdur=0.6,
    variants=[[L(f"kenney_rpg/cloth{c}.ogg", pitch=0.8), L(f"kenney_rpg/clothBelt.ogg", delay=160, gain=-3), L(f"kenney_rpg/footstep0{c}.ogg", delay=330, gain=-4, pitch=0.8)] for c in (1, 3)])
EV["ledge_pull"] = dict(volume=0.9, pitchVar=0.06, maxVoices=2, maxdur=0.6,
    variants=[[L("kenney_rpg/dropLeather.ogg"), L(f"artisticdude_swishes/swish-{i}.wav", pitch=0.65, hp=120, gain=-2), L(f"qubodup_towel/wet_towel_on_floor-{t:02d}.flac", delay=90, gain=-3, pitch=0.9)] for i, t in ((9, 5), (13, 7))])
# NOTE: effort_grunt / hurt_vocal deliberately have no files yet: the only male vocal packs found were CC-BY-SA;
# the game calls them, the engine skips silently.


def run(args):
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"ffmpeg failed: {' '.join(args)}\n{r.stderr[-1500:]}")
    return r.stderr


def render(name, k, layers, spec):
    sr = 44100
    ins, chains, labels = [], [], []
    for i, (path, o) in enumerate(layers):
        full = os.path.join(SRC, path)
        if not os.path.exists(full):
            sys.exit(f"missing source {path}")
        ins += ["-i", full]
        f = [f"aformat=sample_rates={sr}:channel_layouts={'stereo' if spec.get('stereo') else 'mono'}"]
        if o.get("start"):
            f.append(f"atrim=start={o['start']}")
        if o.get("dur"):
            f.append(f"atrim=duration={o['dur'] * o.get('pitch', 1)}")
        f.append("asetpts=PTS-STARTPTS")
        if o.get("pitch", 1) != 1:
            f.append(f"asetrate={int(sr * o['pitch'])},aresample={sr}")
        if o.get("hp"):
            f.append(f"highpass=f={o['hp']}")
        if o.get("lp"):
            f.append(f"lowpass=f={o['lp']}")
        if o.get("gain"):
            f.append(f"volume={o['gain']}dB")
        if o.get("delay"):
            f.append(f"adelay={o['delay']}:all=1")
        chains.append(f"[{i}:a]{','.join(f)}[l{i}]")
        labels.append(f"[l{i}]")
    mix = f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:duration=longest" if len(labels) > 1 else f"{labels[0]}anull"
    md, fo, fi = spec.get("maxdur", 1.0), spec.get("fade", 60), spec.get("fadein", 3)
    post = [mix]
    if not spec.get("loop"):
        post.append("silenceremove=start_periods=1:start_threshold=-50dB")
    post.append(f"atrim=duration={md}")
    if fi:
        post.append(f"afade=t=in:d={fi / 1000}")
    if fo:
        post.append(f"afade=t=out:st={max(0, md - fo / 1000)}:d={fo / 1000}")
    tmp = os.path.join(OUT, f".tmp_{name}_{k}.wav")
    run(["ffmpeg", "-y", "-hide_banner", *ins, "-filter_complex", ";".join(chains) + ";" + ",".join(post) + "[out]", "-map", "[out]", tmp])
    if spec.get("loop"):           # loops: crossfade tail into head so the seam is inaudible
        lt = os.path.join(OUT, f".tmp_{name}_{k}_l.wav")
        xf = min(0.4, md / 4)
        run(["ffmpeg", "-y", "-hide_banner", "-i", tmp, "-filter_complex",
             f"[0]asplit[a][b];[a]atrim=start={xf},asetpts=PTS-STARTPTS[body];[b]atrim=duration={xf},asetpts=PTS-STARTPTS,afade=t=in:d={xf}[head];"
             f"[body][head]concat=n=2:v=0:a=1,atrim=duration={md - xf}[o]", "-map", "[o]", lt])
        # fade the old tail out under the new head
        run(["ffmpeg", "-y", "-hide_banner", "-i", lt, "-af", f"afade=t=out:st={md - 2 * xf}:d={xf},afade=t=in:d=0.001", tmp])
        os.remove(lt)
    peak = float(re.search(r"max_volume: (-?[\d.]+) dB", run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "volumedetect", "-f", "null", "-"])).group(1))
    gain = min(spec.get("peak", -3.0), -3.0) - peak   # -3 dB headroom: the Vorbis encode overshoots by up to 2.5 dB
    out = f"{name}_{k + 1}.ogg"
    run(["ffmpeg", "-y", "-hide_banner", "-i", tmp, "-af", f"volume={gain:.2f}dB,alimiter=limit=0.7:attack=1:release=30:level=disabled", "-c:a", "libvorbis", "-q:a", "4", os.path.join(OUT, out)])
    os.remove(tmp)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.endswith(".ogg"):
            os.remove(os.path.join(OUT, f))
    manifest = {}
    only = sys.argv[1:]
    for name, spec in EV.items():
        if only and name not in only:
            continue
        files = [f"audio/{render(name, k, v, spec)}" for k, v in enumerate(spec["variants"])]
        manifest[name] = {k: spec[k] for k in ("volume", "pitchVar", "maxVoices", "steal", "range", "minGain", "loop") if k in spec}
        manifest[name]["files"] = files
        print(f"{name:16s} {len(files)} variant(s)")
    with open(os.path.join(OUT, "manifest.json"), "w") as fh:
        json.dump(manifest, fh, indent=1)
    print("events:", len(manifest), "->", OUT)


if __name__ == "__main__":
    main()
