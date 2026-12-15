"""Reproduce a Ballistica spaz jump in 1-D, to port its jump strength as a number.

Ballistica (MIT) models the legs as a roller ball hung under the torso on a spring joint
(spaz_physics_tuning.h, kSpazPhysicsTuningBgLimbs). A jump moves the spring's rest point
down by jump_push_distance for jump_steps sim steps, with the spring scaled by
jump_roller_*_scale. ODE turns (stiffness, damping) into ERP/CFM exactly as a spring-damper
(ode_joint.cpp: ERP = hk/(hk+c), CFM = 1/(hk+c)), so k and c are plain N/m and N*s/m.

We integrate the two-mass system two ways:
  * 'implicit': backward Euler at the game's 8 ms step (what ODE's soft constraints amount to)
  * 'fine':     semi-implicit Euler at 0.05 ms (the continuous spring-damper)
and report take-off speed and apex rise of the character's centre of mass.

Run: python3 -I tools/port/sim_jump.py
"""
import json

G = 20.0                      # dWorldSetGravity(0, -20, 0)
STEP = 0.008                  # kGameStepMilliseconds = 8
M_TOTAL = 1.392               # "the character weighs ... 1.392 in all"
R_BALL = 0.3                  # roller mass shape: a 0.3 sphere
M_BALL = 5.0 * 0.125 * (4.0 / 3.0) * 3.141592653589793 * R_BALL ** 3   # density 5 * roller_density
M_UP = M_TOTAL - M_BALL
K, C = 1500.0, 6.0            # roller_joint_stiffness / damping
JUMP_D, JUMP_STEPS = 0.3, 7   # jump_push_distance, jump_steps
JK, JC = 0.4, 0.2             # jump_roller_stiffness_scale / damping_scale
KF, CF = 7000.0, 10.0         # roller_floor_contact_stiffness / damping


def forces(yu, vu, yb, vb, L, k, c):
    s = k * ((yu - yb) - L) + c * (vu - vb)          # spring pushes the bodies apart when compressed (s<0)
    fu = -s - M_UP * G
    fb = s - M_BALL * G
    pen = R_BALL - yb                                 # ball resting on the floor at y = 0
    if pen > 0:
        fb += max(0.0, KF * pen - CF * vb)
    return fu, fb


def run(mode):
    L = 0.6                                           # any rest length; we start from equilibrium
    yb = R_BALL - (M_TOTAL * G) / KF                  # floor sag under the whole weight
    yu = yb + L - (M_UP * G) / K                      # spring sag under the upper body
    vu = vb = 0.0
    com0 = (M_UP * yu + M_BALL * yb) / M_TOTAL
    t, best, takeoff_v, left = 0.0, 0.0, None, False
    h = STEP if mode == 'implicit' else 0.00005
    n_jump = int(round(JUMP_STEPS * STEP / h))
    i = 0
    while t < 1.5:
        jumping = i < n_jump
        Lc = L + (JUMP_D if jumping else 0.0)
        k, c = (K * JK, C * JC) if jumping else (K, C)
        if mode == 'fine':
            fu, fb = forces(yu, vu, yb, vb, Lc, k, c)
            vu += fu / M_UP * h; vb += fb / M_BALL * h
            yu += vu * h; yb += vb * h
        else:
            # backward Euler on the linear system (floor treated as active if touching at step start)
            floor = yb < R_BALL
            kf, cf = (KF, CF) if floor else (0.0, 0.0)
            # unknowns: new velocities; positions y' = y + h v'
            # M_UP vu' = M_UP vu + h*(-k((yu+h vu')-(yb+h vb')-Lc) - c(vu'-vb') - M_UP G)
            # M_BALL vb' = M_BALL vb + h*( k(...) + c(vu'-vb') - M_BALL G + kf(R-(yb+h vb')) - cf vb')
            a11 = M_UP + h * h * k + h * c
            a12 = -(h * h * k + h * c)
            b1 = M_UP * vu + h * (-k * (yu - yb - Lc) - M_UP * G)
            a21 = -(h * h * k + h * c)
            a22 = M_BALL + h * h * k + h * c + h * h * kf + h * cf
            b2 = M_BALL * vb + h * (k * (yu - yb - Lc) - M_BALL * G + kf * (R_BALL - yb))
            det = a11 * a22 - a12 * a21
            nvu, nvb = (b1 * a22 - a12 * b2) / det, (a11 * b2 - a21 * b1) / det
            if floor and kf * (R_BALL - (yb + h * nvb)) - cf * nvb < 0:
                # contacts only push (ODE solves them as an LCP): re-solve without the floor
                a22 -= h * h * kf + h * cf
                b2 -= h * kf * (R_BALL - yb)
                det = a11 * a22 - a12 * a21
                nvu, nvb = (b1 * a22 - a12 * b2) / det, (a11 * b2 - a21 * b1) / det
            vu, vb = nvu, nvb
            yu += h * vu; yb += h * vb
        t += h; i += 1
        com = (M_UP * yu + M_BALL * yb) / M_TOTAL
        vcom = (M_UP * vu + M_BALL * vb) / M_TOTAL
        if not left and yb > R_BALL + 0.002:
            left, takeoff_v = True, vcom
        best = max(best, com - com0)
        if left and vcom < 0 and yb < R_BALL:
            break
    return {'takeoff_v': round(takeoff_v or 0, 3), 'apex_rise': round(best, 3)}


if __name__ == '__main__':
    out = {m: run(m) for m in ('implicit', 'fine')}
    out['masses'] = {'upper': round(M_UP, 4), 'ball': round(M_BALL, 4)}
    print(json.dumps(out, indent=1))
