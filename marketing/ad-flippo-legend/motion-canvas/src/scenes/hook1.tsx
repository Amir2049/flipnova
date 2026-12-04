// HOOK 1 — "WHICH WAY IS DOWN?" (short-form-video: pattern-interrupt + open loop; kinetic-typography: the words
// obey gravity). Drawn, 2.4 s = 4 beats @ 100 BPM. Frame 1 is already the hook: the question is split between the
// floor and the ceiling (half of it hangs upside down), a giant arrow points down. Beat 1 the whole room whips 180°,
// beat 2 it whips back, the arrow splits into two (one up, one down), beat 3 the answer slams: "BOTH."
import {makeScene2D, Rect, Line, Circle, Txt, Grid, Node} from '@motion-canvas/2d';
import {createRef, all, delay, waitFor, easeOutCubic, easeInOutCubic, easeOutBack, easeInCubic, range, makeRef, createSignal, linear} from '@motion-canvas/core';
const CY = '#27d7ff', PU = '#b45cff', YE = '#ffd23f', INK = '#05060d', TX = '#f2f4ff';
const FLOOR = 430, CEIL = -430;
export default makeScene2D(function* (view) {
  view.fill(INK);
  const cam = createRef<Node>(), a = createRef<Txt>(), b = createRef<Txt>(), both = createRef<Txt>(), flash = createRef<Rect>(), ring = createRef<Circle>();
  const up = createRef<Node>(), dn = createRef<Node>();
  const split = createSignal(0), wob = createSignal(0), T = createSignal(0);
  const dust: Rect[] = [];
  const arrow = (dir: number, col: string) => (
    <>
      <Line points={[[0, -150 * dir], [0, 110 * dir]]} stroke={col} lineWidth={46} lineCap={'square'} shadowColor={col} shadowBlur={40} />
      <Line points={[[-95, 40 * dir], [0, 150 * dir], [95, 40 * dir]]} stroke={col} lineWidth={46} lineCap={'square'} lineJoin={'miter'} shadowColor={col} shadowBlur={40} />
    </>
  );
  view.add(
    <Node ref={cam}>
      <Grid width={2600} height={2600} spacing={90} stroke={'#151936'} lineWidth={2} y={() => (T() * 300) % 90} />
      {range(26).map((i) => <Rect ref={makeRef(dust, i)} width={10} height={10} fill={[CY, PU, YE, TX][i % 4]} opacity={0.5}
        x={-1100 + ((i * 397) % 2200)} y={() => ((((i * 211) % 900) - 450 + T() * (120 + (i % 5) * 60)) % 900 + 900) % 900 - 450} />)}
      <Line points={[[-1300, FLOOR], [1300, FLOOR]]} stroke={CY} lineWidth={18} shadowColor={CY} shadowBlur={40} />
      <Line points={[[-1300, CEIL], [1300, CEIL]]} stroke={PU} lineWidth={18} shadowColor={PU} shadowBlur={40} />
      <Txt ref={a} fontFamily={'Cairo'} fontWeight={900} fontSize={230} fill={TX} y={FLOOR - 185} text={'WHICH WAY'} shadowColor={'#000'} shadowBlur={30} />
      <Txt ref={b} fontFamily={'Cairo'} fontWeight={900} fontSize={230} fill={YE} y={CEIL + 185} rotation={180} text={'IS DOWN?'} shadowColor={'#000'} shadowBlur={30} />
      <Node ref={dn} scale={0.62} y={() => split() * 60} rotation={() => wob()}>{arrow(1, TX)}</Node>
      <Node ref={up} scale={0.62} y={() => -split() * 60} opacity={() => split()} rotation={() => -wob()}>{arrow(-1, CY)}</Node>
    </Node>,
  );
  view.add(<Circle ref={ring} size={0} stroke={YE} lineWidth={40} opacity={0} />);
  view.add(<Txt ref={both} fontFamily={'Cairo'} fontWeight={900} fontSize={330} fill={YE} text={'BOTH.'} shadowColor={'#000'} shadowBlur={40} opacity={0} />);
  view.add(<Rect ref={flash} width={1920} height={1080} fill={'#fff'} opacity={0} />);

  const whip = (to: number, d: number) => all(cam().rotation(to, d, easeInOutCubic), cam().scale(0.82, d / 2).to(1, d / 2), flash().opacity(0.25, d / 2).to(0, 0.2));
  yield* all(
    T(2.4, 2.4, linear),
    // frame 1: the words already landing (no fade-up), the arrow already swinging
    a().scale(1.35, 0).to(1, 0.22, easeOutBack), b().scale(1.35, 0).to(1, 0.22, easeOutBack),
    wob(-8, 0.15).to(8, 0.15).to(-6, 0.15).to(0, 0.15),
    // beat 1 (0.6 s): the room whips upside down — now the other half of the question is the right way up
    delay(0.47, whip(180, 0.26)),
    // beat 2 (1.2 s): whips back, faster, and the arrow splits in two
    delay(1.1, all(whip(360, 0.2), delay(0.1, split(1, 0.3, easeOutBack)))),
    // beat 3 (1.8 s): the answer slams, the question words get knocked to the floor and the ceiling
    delay(1.72, all(
      a().y(FLOOR + 300, 0.18, easeInCubic), b().y(CEIL - 300, 0.18, easeInCubic),
      split(4.6, 0.22, easeOutCubic),
      delay(0.08, all(both().opacity(1, 0.02), both().scale(2.4, 0).to(1, 0.22, easeOutBack),
        ring().opacity(1, 0).to(0, 0.45), ring().size(120, 0).to(1500, 0.45, easeOutCubic), ring().lineWidth(40, 0).to(4, 0.45),
        flash().opacity(0.45, 0.02).to(0, 0.3), cam().y(-26, 0.04).to(18, 0.06).to(0, 0.1))),
    )),
  );
});
