// HOOK — "Gravity is broken." (hook-product-video-hooks: absurd → payoff; picture, text and motion say one thing)
// 0.0 s already in motion: everything in the room falls UP. 0.6 s it slams into the ceiling (beat 1).
// 1.2 s a tap (beat 2) → everything falls back and slams the floor on beat 3 (1.8 s) → the payoff line lands.
// animation-basics: gravity = ease-in (no easing at impact), squash on collision conserving area, follow-through
// on the text, staging (one action at a time), overshoot only on the emphasis.
import {makeScene2D, Rect, Line, Circle, Txt, Grid, Node, Img} from '@motion-canvas/2d';
import {createRef, all, delay, waitFor, easeInCubic, easeOutCubic, easeInQuad, easeOutBack, spring, PlopSpring, StrikeSpring, range, makeRef, useRandom, createSignal, linear} from '@motion-canvas/core';
const CY = '#27d7ff', PU = '#b45cff', YE = '#ffd23f', RE = '#ff3355', INK = '#05060d', TX = '#f2f4ff';
const FLOOR = 400, CEIL = -400;
export default makeScene2D(function* (view) {
  view.fill(INK);
  const rnd = useRandom(7);
  const cam = createRef<Node>(), hero = createRef<Img>(), title = createRef<Txt>(), pay1 = createRef<Txt>(), pay2 = createRef<Txt>(), tap = createRef<Node>(), flash = createRef<Rect>();
  const ceilGlow = createSignal(0.5), floorGlow = createSignal(1);
  const items: Node[] = [], rings: Circle[] = [];
  // the room's loose objects: coins and blocks spread over the floor (sizes and spots seeded)
  const spec = range(9).map((i) => ({ x: -840 + i * 210 + rnd.nextInt(-30, 30), coin: i % 2 === 0, s: i % 2 === 1 ? rnd.nextInt(110, 160) : 70, c: [CY, PU, '#3dff9a', '#ff7ac8'][i % 4], d: rnd.nextFloat(0, 0.12), r: rnd.nextInt(-40, 40) }));
  view.add(
    <Node ref={cam}>
      <Grid width={2200} height={1300} spacing={90} stroke={'#151936'} lineWidth={2} />
      <Line points={[[-1000, FLOOR], [1000, FLOOR]]} stroke={CY} lineWidth={16} shadowColor={CY} shadowBlur={30} opacity={() => 0.35 + 0.65 * floorGlow()} />
      <Line points={[[-1000, CEIL], [1000, CEIL]]} stroke={PU} lineWidth={16} shadowColor={PU} shadowBlur={30} opacity={() => 0.35 + 0.65 * ceilGlow()} />
      {spec.map((o, i) => o.coin
        ? <Rect ref={makeRef(items, i)} x={o.x} y={FLOOR - o.s / 2 - 8} width={o.s} height={o.s * 1.15} radius={6} fill={YE} stroke={'#b8860b'} lineWidth={6}><Rect width={8} height={o.s * 0.6} fill={'#b8860b'} /></Rect>
        : <Rect ref={makeRef(items, i)} x={o.x} y={FLOOR - o.s / 2 - 8} width={o.s} height={o.s} radius={8} fill={o.c} rotation={o.r / 4} shadowColor={o.c} shadowBlur={20} />)}
      <Img ref={hero} src={'/flippo.png'} width={300} height={300} x={-80} y={FLOOR - 158} smoothing={false} />
      <Txt ref={title} fontFamily={'Cairo'} fontWeight={900} fontSize={210} fill={TX} y={-40} text={'GRAVITY BROKE.'} shadowColor={'#000'} shadowBlur={30} />
    </Node>,
  );
  view.add(<Txt ref={pay1} fontFamily={'Cairo'} fontWeight={900} fontSize={170} fill={TX} y={-300} text={'ONE TAP…'} opacity={0} />);
  view.add(<Txt ref={pay2} fontFamily={'Cairo'} fontWeight={900} fontSize={170} fill={YE} y={-90} text={'FLIPS THE WORLD.'} opacity={0} />);
  view.add(<Node ref={tap} x={640} y={0} opacity={0}>{range(3).map((i) => <Circle ref={makeRef(rings, i)} size={80} stroke={YE} lineWidth={10} opacity={0} />)}<Circle size={90} fill={YE} /></Node>);
  view.add(<Rect ref={flash} width={1920} height={1080} fill={'#fff'} opacity={0} />);

  // fall to a surface: ease-in (gravity), then a squash that springs back (area conserved: sx = 1/sy)
  function* fallTo(n: Node, y: number, t: number, d = 0, up = true) {
    yield* waitFor(d);
    yield* n.y(y, t - d, easeInCubic);
    yield* spring(StrikeSpring, 0.62, 1, 0.4, (v) => { n.scale.y(v); n.scale.x(1 / v); });
    void up;
  }
  // 0.00–0.60: everything falls UP (already moving on frame 1: the first frame is the hook)
  hero().y(FLOOR - 200); title().y(-60);
  yield* all(
    fallTo(hero(), CEIL + 158, 0.6), hero().rotation(180, 0.6, easeInCubic),
    ...items.map((n, i) => fallTo(n, CEIL + n.height() / 2 + 8, 0.6 + spec[i].d * 0.5, 0)),
    title().y(CEIL + 150, 0.62, easeInCubic), title().scale.y(-1, 0.62, easeInQuad),
    ceilGlow(1, 0.6), floorGlow(0.3, 0.6),
    delay(0.6, all(cam().y(-26, 0.05).to(10, 0.08).to(0, 0.1), flash().opacity(0.12, 0.03).to(0, 0.2))),
  );
  // ~0.95–1.20: hold upside-down (stillness reads), then the tap (beat 2)
  yield* all(tap().opacity(1, 0.12), waitFor(0.12));
  yield* all(...rings.map((r, i) => delay(i * 0.05, all(r.size(80, 0).to(420, 0.45, easeOutCubic), r.opacity(1, 0).to(0, 0.45, easeInCubic)))),
    // the flip: everything falls back to the floor and slams on beat 3
    delay(0.08, all(
      fallTo(hero(), FLOOR - 158, 0.55), hero().rotation(360, 0.55, easeInCubic),
      ...items.map((n, i) => fallTo(n, FLOOR - n.height() / 2 - 8, 0.5 + spec[i].d * 0.4, 0)),
      title().y(FLOOR - 150, 0.5, easeInCubic), title().scale.y(1, 0.5, easeInQuad), title().opacity(0, 0.5, easeInCubic),
      ceilGlow(0.3, 0.5), floorGlow(1, 0.5), tap().opacity(0, 0.3),
      delay(0.55, all(cam().y(30, 0.05).to(-12, 0.08).to(0, 0.1), flash().opacity(0.16, 0.03).to(0, 0.25))),
    )));
  // payoff line lands with overshoot, one line then the other (stagger 120 ms)
  yield* all(
    pay1().opacity(1, 0.08), pay1().scale(1.6, 0).to(1, 0.3, easeOutBack),
    delay(0.12, all(pay2().opacity(1, 0.08), pay2().scale(1.6, 0).to(1, 0.3, easeOutBack))),
  );
  yield* waitFor(0.55);
  yield* all(pay1().y(-360, 0.2, easeInCubic), pay1().opacity(0, 0.2), pay2().y(-20, 0.2, easeInCubic), pay2().opacity(0, 0.2), hero().x(1100, 0.3, easeInCubic));
});
