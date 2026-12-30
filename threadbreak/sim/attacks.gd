extends RefCounted
# EVERY BLOW AS DATA. Times are frames of 1/60 s, whatever the rules or the screen run at: wind up, live, recover, and how long the picture stands still when it lands.
# One button. Which blow it is comes from what he is doing: on the floor, in the air, on the thread, thrown by it, stick up or down, held, or right after a parry.
#   dmg, stg   what it takes from the beast's life and from its balance          reach, cone   how far, how wide (cosine) in front of the blade
#   keep       share of his running speed on the floor while he strikes          fam           blows of one family do not feed the flow twice
#   lock       a miss costs the whole recovery: no dash, jump or thread out of it   late       frames after a hit until he may leave a locked blow
#   heavy      cuts through the plates in front and breaks the beast off when it aims to spit
const F := 1.0 / 60.0
const A := {
	"lash": {"f": [4, 3, 8], "stop": 2, "dmg": 10.0, "stg": 4.0, "reach": 2.7, "cone": 0.35, "keep": 0.8, "fam": "lash", "next": "twin"},
	"twin": {"f": [5, 4, 10], "stop": 2, "dmg": 11.0, "stg": 5.0, "reach": 2.8, "cone": 0.35, "keep": 0.7, "fam": "lash", "next": "cross"},
	"cross": {"f": [7, 5, 13], "stop": 4, "dmg": 18.0, "stg": 10.0, "reach": 3.0, "cone": 0.2, "keep": 0.4, "fam": "cross"},
	"heavy": {"f": [14, 5, 20], "stop": 5, "dmg": 24.0, "stg": 18.0, "reach": 3.2, "cone": 0.1, "keep": 0.2, "fam": "heavy", "lock": true, "late": 8, "heavy": true},
	"rise": {"f": [6, 5, 12], "stop": 3, "dmg": 12.0, "stg": 7.0, "reach": 2.7, "cone": 0.0, "keep": 1.0, "fam": "rise"},
	"air": {"f": [4, 5, 7], "stop": 2, "dmg": 12.0, "stg": 6.0, "reach": 2.7, "cone": 0.3, "keep": 1.0, "fam": "air"},
	"orbit": {"f": [4, 8, 8], "stop": 3, "dmg": 13.0, "stg": 6.0, "reach": 3.0, "cone": -0.2, "keep": 1.0, "fam": "orbit"},
	"cyclone": {"f": [4, 14, 10], "stop": 4, "dmg": 17.0, "stg": 10.0, "reach": 3.0, "cone": -1.0, "keep": 1.0, "fam": "cyclone"},      # along the orbit he flies, once in a pass
	"bounce": {"f": [5, 6, 10], "stop": 3, "dmg": 9.0, "stg": 6.0, "reach": 2.3, "cone": 0.3, "keep": 1.0, "fam": "bounce"},
	"grapple": {"f": [6, 5, 12], "stop": 4, "dmg": 18.0, "stg": 12.0, "reach": 3.0, "cone": -0.4, "keep": 1.0, "fam": "grapple"},
	"sling": {"f": [4, 18, 16], "stop": 5, "dmg": 30.0, "stg": 30.0, "reach": 2.7, "cone": -0.2, "keep": 1.0, "fam": "sling", "heavy": true},
	"counter": {"f": [3, 5, 10], "stop": 5, "dmg": 22.0, "stg": 25.0, "reach": 3.4, "cone": -0.2, "keep": 1.0, "fam": "counter", "heavy": true},
	# 4.0, only where the king is (sim/weave.gd).  react: what it does to a light one: push, pop (up), trip, launch (away), spike (down), carry; go: m/s he steps in with
	"drive": {"f": [4, 15, 11], "stop": 5, "dmg": 17.0, "stg": 14.0, "reach": 1.7, "cone": -0.2, "keep": 1.0, "fam": "kick", "react": "launch"},
	"hammer": {"f": [10, 5, 17], "stop": 6, "dmg": 24.0, "stg": 18.0, "reach": 3.1, "cone": -0.1, "keep": 0.2, "fam": "hammer", "react": "pop", "heavy": true, "go": 6.0},
	"trip": {"f": [5, 5, 11], "stop": 3, "dmg": 9.0, "stg": 6.0, "reach": 2.4, "cone": 0.0, "keep": 0.5, "fam": "trip", "react": "trip", "go": 7.0},
	"heel": {"f": [4, 7, 8], "stop": 3, "dmg": 13.0, "stg": 7.0, "reach": 2.5, "cone": -1.0, "keep": 1.0, "fam": "heel", "react": "juggle"},
	"axe": {"f": [7, 6, 12], "stop": 6, "dmg": 20.0, "stg": 14.0, "reach": 2.8, "cone": -0.3, "keep": 1.0, "fam": "axe", "react": "spike", "heavy": true},
	"swingkick": {"f": [3, 42, 8], "stop": 5, "dmg": 20.0, "stg": 14.0, "reach": 1.9, "cone": -1.0, "keep": 1.0, "fam": "kick", "react": "carry"},
	"yoyo": {"f": [6, 30, 7], "stop": 3, "dmg": 13.0, "stg": 9.0, "reach": 7.2, "cone": -1.0, "keep": 0.35, "fam": "yoyo", "react": "push"},
	"world": {"f": [6, 26, 12], "stop": 3, "dmg": 12.0, "stg": 9.0, "reach": 3.6, "cone": -1.0, "keep": 0.35, "fam": "world", "react": "pop"},
	"meteor": {"f": [7, 60, 16], "stop": 7, "dmg": 26.0, "stg": 24.0, "reach": 1.7, "cone": -1.0, "keep": 0.0, "fam": "meteor", "react": "spike", "heavy": true, "lock": true, "late": 6},
	"draw": {"f": [6, 4, 14], "stop": 7, "dmg": 13.0, "stg": 12.0, "reach": 0.0, "cone": -1.0, "keep": 0.2, "fam": "draw", "react": "push", "heavy": true},
	"slam": {"f": [13, 3, 13], "stop": 7, "dmg": 26.0, "stg": 14.0, "reach": 0.0, "cone": -1.0, "keep": 0.1, "fam": "slam", "react": "spike", "heavy": true, "lock": true, "late": 4},
	# 13.0: with somebody on the thread. clash: his head against the next one; driver: up there, down with him, turning
	"clash": {"f": [7, 3, 12], "stop": 8, "dmg": 26.0, "stg": 20.0, "reach": 0.0, "cone": -1.0, "keep": 0.2, "fam": "clash", "react": "launch", "heavy": true, "lock": true, "late": 4},
	"driver": {"f": [6, 70, 14], "stop": 9, "dmg": 36.0, "stg": 24.0, "reach": 0.0, "cone": -1.0, "keep": 0.0, "fam": "driver", "react": "spike", "heavy": true, "lock": true, "late": 5},
	"hurl": {"f": [3, 4, 12], "stop": 4, "dmg": 28.0, "stg": 14.0, "reach": 0.0, "cone": -1.0, "keep": 0.4, "fam": "hurl", "react": "carry"},
	"knee": {"f": [3, 12, 9], "stop": 5, "dmg": 15.0, "stg": 9.0, "reach": 0.0, "cone": -1.0, "keep": 1.0, "fam": "knee", "react": "launch"},
	# 14.0: on the thread (sim/rope.gd)
	"bungee": {"f": [4, 80, 14], "stop": 7, "dmg": 20.0, "stg": 18.0, "reach": 0.0, "cone": -1.0, "keep": 1.0, "fam": "bungee", "react": "pop", "heavy": true},
	"hook": {"f": [5, 30, 6], "stop": 5, "dmg": 16.0, "stg": 10.0, "reach": 0.0, "cone": -1.0, "keep": 1.0, "fam": "hook", "react": "launch"},
	# 16.0: out of a swing, before he lands (sim/air.gd)
	"flykick": {"f": [4, 46, 22], "stop": 6, "dmg": 22.0, "stg": 16.0, "reach": 1.55, "cone": 0.1, "keep": 0.8, "fam": "flykick", "react": "kicked", "heavy": true},
	"snip": {"f": [4, 70, 8], "stop": 4, "dmg": 10.0, "stg": 6.0, "reach": 2.3, "cone": -0.2, "keep": 1.0, "fam": "cut", "react": "push"},
	# 16.0, THE LANE. upper: his feet stay, the other one goes up. through: the dash as a cut. dive: down with the foot, on the slant. toss: his own blow turned round on him
	"upper": {"f": [6, 5, 13], "stop": 0, "dmg": 9.0, "stg": 9.0, "reach": 2.9, "cone": -0.3, "keep": 0.15, "fam": "upper", "react": "upper"},
	"through": {"f": [0, 10, 7], "stop": 0, "dmg": 9.0, "stg": 6.0, "reach": 1.25, "cone": -1.0, "keep": 1.0, "fam": "through", "react": "turn"},
	"dive": {"f": [5, 60, 21], "stop": 0, "dmg": 24.0, "stg": 18.0, "reach": 1.5, "cone": -0.2, "keep": 0.3, "fam": "dive", "react": "driven", "heavy": true, "lock": true, "late": 3},
	"toss": {"f": [4, 12, 11], "stop": 0, "dmg": 16.0, "stg": 22.0, "reach": 1.7, "cone": -0.4, "keep": 1.0, "fam": "toss", "react": "tossed", "heavy": true},
	"break": {"f": [6, 36, 14], "stop": 8, "dmg": 56.0, "stg": 45.0, "reach": 2.9, "cone": -0.4, "keep": 1.0, "fam": "break", "heavy": true},
}
const NAME := {"upper": "UPPERCUT", "through": "RIGHT THROUGH", "dive": "METEOR KICK", "toss": "THROWN BACK", "flykick": "FLYING KICK", "snip": "ROPE CUT", "prop": "BOWLED OVER", "lash": "QUICK LASH", "twin": "TWIN LASH", "cross": "CROSS CUT", "heavy": "HEAVY BREAK", "rise": "RISING THREAD", "air": "AIR LASH", "orbit": "ORBIT SLASH", "cyclone": "THREAD CYCLONE", "bounce": "DOWN BOUNCE", "grapple": "GRAPPLE STRIKE", "sling": "SLINGSHOT", "counter": "COUNTER LASH", "guard": "THREAD PARRY", "slip": "PERFECT DODGE", "trap": "THREAD TRAP", "bolt": "RETURN", "tie": "TIED THREAD", "iron": "FALLING IRON", "plate": "ITS OWN PLATE", "steal": "STOLEN CHARGE", "break": "THREADBREAK", "drive": "FLYING KICK", "hammer": "SPOOL HAMMER", "trip": "LOW SWEEP", "heel": "WHIRL HEEL", "axe": "AXE KICK", "swingkick": "SWING KICK", "yoyo": "REEL OUT", "world": "ROUND THE WORLD", "meteor": "METEOR", "draw": "DRAWN TIGHT", "slam": "OVER THE SHOULDER", "clash": "HEADS TOGETHER", "driver": "PILE DRIVER", "hurl": "THROWN", "knee": "REELED IN", "ball": "WRECKING BALL", "bungee": "BUNGEE", "hook": "HOOKED KICK", "strung": "STRUNG UP", "torn": "TORN AWAY", "flail": "WHIRLED", "mate": "YOUR PUPPET"}
# the longer chains of 4.0, and how hard the first ones step in
const WOUND := ["heavy", "yoyo", "world", "meteor"]; const NEXT := {"cross": "hammer", "air": "heel", "heel": "axe"}; const GO := {"lash": 7.0, "twin": 8.0, "cross": 9.0}; const REACT := {"cross": "launch", "heavy": "launch", "rise": "launch", "air": "juggle", "orbit": "push", "bounce": "push", "counter": "launch", "sling": "launch", "break": "launch"}
# --- 14.0: what brings a small one to his knees and no further: every blow that can be hammered from the floor. The thread, a throw, a swing or a fall ends him
const SOFT := ["lash", "twin", "cross", "hammer", "heavy", "trip", "yoyo", "world", "rise", "air", "heel", "bounce", "hook", "bump", "axe", "drive", "upper", "through"]
# --- how strength adds up:  dmg * (1 + SPEED * speed towards it) * (1 + FLOW * flow) * weak point, never more than MOST
const SPEED := 0.5
const CYC := {"v": 13.0, "ahead": 3.0, "behind": 0.8, "wide": 2.0, "way": 0.35, "again": 1.6}      # so fast at least; m of the orbit in front of and behind him, m to both sides of it; how well the stick must agree; s until the same swing may do it again
const HEAVY_UP := 17.0
const BACKS := 2             # so often in one flight something new that he hits, or a ring of an enemy, gives the dash back
const SIDE := 0.6            # flying past counts this much of the speed; flying away counts nothing
const FLOW := 0.03
const FLOW_MAX := 10         # a new kind of blow feeds it, the same one again does not
const DULL := 0.17; const FREE := 2; const MEMORY := 5      # it gets used to a blow: every time one of the last MEMORY was of the same kind, beyond FREE, takes this much off life and balance both. One other blow in between does not wipe that out; a parry or a perfect dodge does
const KIN := {"twin": "lash", "cross": "lash", "hammer": "lash", "heel": "air", "axe": "air"}               # the chain of three is one thing: one button
const FLOW_T := 3.2
const WEAK := 1.2; const OPEN := 1.7
const MOST := 2.4
# --- holding the button winds up the heavy one
const HOLD := 0.17
const FULL := 0.42
const FULL_DMG := 1.15       # winding up is for its balance, the quick blows are for its life
const FULL_STG := 1.6
const INTO := 0.09           # s after a blow has landed until another kind may follow
const GRACE := 0.30          # so long after a blow the next press still goes on with the chain
# --- defence
const PARRY := 0.133         # HIT so short before the horns arrive
const FRESH := 0.35          # and only if the button had been left alone that long: hammering never parries
const SLIP := 0.11           # DASH so short before anything arrives
const COUNTER := 0.50        # after either, HIT is the counter
const GUARDED := ["charge", "gore", "tail", "sweep", "swing", "puppet", "crow", "swat", "twirl", "pin", "club"]      # what a blade can meet; waves, fire and the shaking off cannot be met
const SLIPPED := ["charge", "gore", "tail", "wave", "bolt", "shake", "slam", "sweep", "clap", "needle", "swing", "chomp", "puppet", "drop", "crow", "storm", "hook", "jaw", "swat", "twirl", "point", "pin", "club", "ball", "keg"]
# --- the trap: DOWN + THREAD on the floor
const TRAP_T := 9.0
const TRAP_REST := 9.0
const TRAP_W := 1.5
# --- the slingshot is as strong as the pull was long: from a ring right beside him it is a slap
const PULL := [3.0, 8.5]     # m of thread: nothing, everything
const LIMP := 0.35           # what is left of its blow without any pull
const SLACK := 4.0           # s until a ring that threw him in a fight holds again: the next shot comes from another one
const FLING := 0.6           # so long after the slingshot HIT still carries it
const STONE := 8.5           # and so far away it still finds the beast
# --- what is saved up (0..100): from letting go well, from its charge, from chains; strong blows, a second dash and a short slingshot take it
const KEEP := 2.0; const LEAK := 8.0
const SPEND := 50.0; const SPENT := 0.30      # a strong blow takes up to SPEND and is up to so much stronger
const DASH_COST := 35.0; const PULL_COST := 25.0
# --- stealing the charge: THREAD on the horn while it runs
const STEAL := 9.5; const STEAL_V := 20.0; const STEAL_BANK := 20.0
# --- UNBOUND: so many different feats (sim/player.gd feat) and for a while two threads are his. Being hurt costs the last feat, or ends it
const DIVE := 3.4      # m he must have fallen onto it for LAUNCH: an ordinary bounce goes up two, so nobody gets it by accident
const FEATS := 5; const FREE_T := 8.0; const FREE_REST := 10.0; const FREE_REACH := 3.0; const FREE_ARM := 3.2
const BREAK_FAR := 15.0; const BREAK_V := 26.0; const BREAK_BANK := 0.6; const BREAK_MOST := 190.0
const LIFT := [7.5, 6.5, 4.0, 0.0]      # what a blow in the air holds him up by, less every time until he touches the floor or a thread
