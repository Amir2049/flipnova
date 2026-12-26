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
const SAVE := 18.5           # reach while falling below the last floor
const TBUF := 0.16           # THREAD pressed a little early still catches
const SWING_G := 34.0
const PUMP := 17.0
const REEL := 0.80           # the thread shortens to this share right after it catches: it lifts him off the floor
const REEL_SPEED := 9.0
const MIN_LEN := 2.6
const CLEAR := 1.35          # so far above the floor at the lowest point
const LET_GO := 1.06
const GOLD := 2.4            # let go while rising, past this angle: a push
const GOLD_ANGLE := 0.42
const CAP := 27.0
const ZIP := 25.0
const ZIP_T := 0.42
# --- hit
const H_START := 0.035
const H_ACT := 0.13
const H_REST := 0.13
const H_REACH := 2.7
const POGO := 13.5
const DMG := 4.0
const DMG_V := 0.36          # speed is strength
const AIR_K := 0.14          # every hit without touching the floor makes the next one stronger
const AIR_MAX := 6
const STOP_L := 0.035
const STOP_H := 0.075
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
