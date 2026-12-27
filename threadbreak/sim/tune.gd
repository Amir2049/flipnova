extends RefCounted
# EVERY NUMBER OF THE FEEL, in one place. Metres, seconds, y is up. Nothing in here is a "result": they are what the pilot's runs and the pictures were tuned with.
const DT := 1.0 / 120.0
# --- body
const HX := 0.30
const HY := 0.72
# --- on the ground and in the air
const RUN := 9.0
const ACC := 95.0            # full speed in about 0.1 s
const BRAKE := 110.0
const AIR_ACC := 46.0
const AIR_BRAKE := 14.0      # stick let go in the air: he hardly slows down
const OVER_GROUND := 22.0    # faster than RUN: the ground eats the surplus slowly, the air hardly
const OVER_AIR := 1.6
const GRAV := 45.0
const FALL := 1.22           # falling is heavier than rising
const JUMP := 15.6
const CUT := 0.45
const MAX_FALL := 24.0
const FAST_FALL := 32.0
const COYOTE := 0.12
const BUFFER := 0.15
const CORNER := 0.34         # a head that just clips a corner slides around it
const STEP := 0.45           # feet that just miss a ledge get up on it
# --- dash
const DASH := 21.0
const DASH_T := 0.15
const DASH_REST := 0.35
# --- thread
const REACH := 12.5
const AHEAD := 0.10             # a ring that moves is judged where it will be when the thread is there
const SAVE := 18.5           # reach while falling below the last floor
const TBUF := 0.16           # THREAD pressed a little early still catches
const SWING_G := 34.0
const PUMP := 17.0
const REEL := 0.80           # the thread shortens to this share right after it catches: it lifts him off the floor
const REEL_SPEED := 9.0
const MIN_LEN := 2.6
const CLEAR := 1.35          # so far above the floor at the lowest point
# --- letting go: how good the moment is (0..1: angle, speed, where he points), and what it gives. Never added up: each time a share of the speed he has
const BEST := 0.80; const WIDE := 0.50      # rad from straight down: the best place, and how far from it is worth nothing
const TIER := [0.42, 0.62, 0.85]            # good, very good, perfect
const GAIN := [1.0, 1.05, 1.10, 1.15]
const SAVED := [0.0, 6.0, 12.0, 22.0]       # what the bank gets
static func tier(q: float) -> int: return 0 if q < TIER[0] else 1 if q < TIER[1] else 2 if q < TIER[2] else 3
# --- an open wrist: what moves and may be caught carries him, close above it, and he leaves it the way he points (sim/player.gd way_out)
const W_LEN := 2.6; const W_REEL := 20.0    # m of thread, and how fast he is drawn up to it
const W_SWING := 11.0                       # so fast at most he swings against what carries him: it is a ride, not a wheel
const W_STILL := 3.0                        # slower than this it gives nothing: an ordinary ring
const W_OUT := [12.0, 0.36, 21.0]           # m/s he leaves with: this, and so much of its own speed, never more than that. Once in each run
const W_CALM := 2.2; const W_WANT := 0.45   # how soon he hangs still over it; how much sooner an open wrist is taken than a ring
const W_STOP := 17.0; const W_KEEP := 0.25   # what carried him strikes something: he swings on, not round it; and for so long its speed is still his to take
const LIFTS := 0.10                         # rad a very good one turns him upwards
const LATE := 0.05                          # so long after the best moment it still counts
const EYE := 0.08                           # a ring that has just gone out of reach is still caught
const GLIDE := 0.10                         # s after a landing in which the floor eats no speed
const CAP := 27.0
const ZIP := 25.0
const ZIP_T := 0.42
# --- hit: the blows themselves are in attacks.gd
const H_REACH := 2.7
const POGO := 13.5
# --- hurt
const HEARTS := 4
const SAFE_T := 1.1
const RETRY := 0.75
# --- the other runner: THREAD on him throws you past, and tugs him back a little
const FOE_T := 0.55
const FOE_V := 19.0
const FOE_REST := 8.0        # s before he can be used again
const FOE_REACH := 13.0
const TUG := 0.45            # what is left of his speed
