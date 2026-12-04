// "How to play" — vector motion graphics in Motion Canvas (VideoZero skills).
// animation-basics: anticipation before each jump, squash & stretch conserving area, arcs, ease-in exits,
// emphasis with overshoot (PlopSpring), one action at a time (staging).
import {makeScene2D, Rect, Line, Circle, Txt, Grid, Node, Ray} from '@motion-canvas/2d';
import {createRef, all, chain, waitFor, sequence, easeOutCubic, easeInCubic, easeInOutCubic, spring, PlopSpring, StrikeSpring, createSignal, range, makeRef, delay, linear, easeOutBack} from '@motion-canvas/core';

const CY = '#27d7ff', PU = '#b45cff', YE = '#ffd23f', RE = '#ff3355', INK = '#05060d', TX = '#f2f4ff';

export default makeScene2D(function* (view) {
  view.fill(INK);
  const grid = createRef<Grid>(), floor = createRef<Line>(), ceil = createRef<Line>(), hero = createRef<Node>(), body = createRef<Rect>();
  const arrow = createRef<Ray>(), title = createRef<Txt>(), sub = createRef<Txt>(), tap = createRef<Node>(), finger = createRef<Circle>();
  const rings: Circle[] = [];
  const gravUp = createSignal(0); // 0 = floor, 1 = ceiling
  const Y = 215, S = 150;
  view.add(<>
    <Grid ref={grid} width={1920} height={1080} spacing={80} stroke={'#1b1f3d'} lineWidth={2} start={0.5} end={0.5} />
    <Line ref={floor} points={[[-760, Y + S / 2], [760, Y + S / 2]]} stroke={CY} lineWidth={14} lineCap={'round'} end={0} shadowColor={CY} shadowBlur={30}
      opacity={() => 0.45 + 0.55 * (1 - gravUp())} />
    <Line ref={ceil} points={[[760, -Y - S / 2], [-760, -Y - S / 2]]} stroke={PU} lineWidth={14} lineCap={'round'} end={0} shadowColor={PU} shadowBlur={30}
      opacity={() => 0.45 + 0.55 * gravUp()} />
    <Txt ref={title} fontFamily={'Cairo'} fontWeight={900} fontSize={96} fill={TX} y={-430} text={'ضغطة = الجاذبية تتقلب'} opacity={0} />
    <Node ref={hero} x={-330} y={Y} scale={0}>
      <Rect ref={body} width={S} height={S} radius={22} fill={RE} shadowColor={'#ff335588'} shadowBlur={40}>
        <Rect x={-24} y={-14} width={22} height={30} radius={5} fill={'#fff'} />
        <Rect x={26} y={-14} width={22} height={30} radius={5} fill={'#fff'} />
        <Rect x={-20} y={-10} width={10} height={14} radius={3} fill={INK} />
        <Rect x={30} y={-10} width={10} height={14} radius={3} fill={INK} />
      </Rect>
      <Ray ref={arrow} from={[0, 100]} to={[0, 165]} stroke={YE} lineWidth={12} endArrow arrowSize={26} lineCap={'round'} end={0} />
    </Node>
    <Node ref={tap} x={420} y={20} opacity={0}>
      {range(3).map((i) => <Circle ref={makeRef(rings, i)} size={60} stroke={YE} lineWidth={8} opacity={0} />)}
      <Circle ref={finger} size={70} fill={YE} />
    </Node>
    <Txt ref={sub} fontFamily={'Cairo'} fontWeight={800} fontSize={56} fill={YE} x={420} y={230} text={'اضغط'} opacity={0} />
  </>);

  function* pulse() {
    yield* all(finger().scale(0.7, 0.08, easeInCubic), ...rings.map((r, i) => delay(i * 0.06, all(r.size(60, 0).to(360, 0.5, easeOutCubic), r.opacity(1, 0).to(0, 0.5, easeInCubic)))), delay(0.08, finger().scale(1, 0.2, easeOutBack)));
  }
  // one flip: anticipation squash → stretch along the travel → land with a strike squash, arrow turns over with a spring
  function* flip(to: number) {
    const dir = to === 1 ? -1 : 1, yEnd = to === 1 ? -Y : Y;
    yield* all(body().scale.y(0.78, 0.07, easeOutCubic), body().scale.x(1.18, 0.07, easeOutCubic));
    yield* all(
      gravUp(to, 0.3, easeInOutCubic),
      spring(StrikeSpring, arrow().rotation(), to === 1 ? 180 : 0, 0.5, (v) => arrow().rotation(v)),
      chain(all(body().scale.y(1.32, 0.1), body().scale.x(0.78, 0.1)), all(body().scale.y(1, 0.2), body().scale.x(1, 0.2))),
      hero().y(yEnd, 0.28, easeInCubic),
      hero().x(hero().x() + 120 * (to === 1 ? 1 : -1), 0.28, easeInOutCubic),
    );
    yield* all(body().scale.y(0.72, 0.05), body().scale.x(1.26, 0.05));
    yield* spring(PlopSpring, 0.72, 1, 0.5, (v) => { body().scale.y(v); body().scale.x(1 / v); });
    void dir;
  }

  // 0.0–0.5: the stage builds (grid opens from the centre, floor and ceiling draw in from opposite sides)
  yield* all(
    grid().start(0, 0.5, easeOutCubic), grid().end(1, 0.5, easeOutCubic),
    floor().end(1, 0.45, easeOutCubic), delay(0.08, ceil().end(1, 0.45, easeOutCubic)),
    delay(0.15, spring(PlopSpring, 0, 1, 0.5, (v) => hero().scale(v))),
    delay(0.2, all(title().opacity(1, 0.3), title().y(-490, 0).to(-445, 0.35, easeOutCubic))),
    delay(0.3, arrow().end(1, 0.25, easeOutCubic)),
  );
  // 0.5–1.5: tap → flip up
  yield* all(tap().opacity(1, 0.15), sub().opacity(1, 0.15));
  yield* all(pulse(), delay(0.1, flip(1)));
  yield* waitFor(0.25);
  // 1.5–2.4: tap → flip back down, then everything exits (ease-in)
  yield* all(pulse(), delay(0.1, flip(0)));
  yield* waitFor(0.2);
  yield* all(title().opacity(0, 0.15, easeInCubic), tap().opacity(0, 0.15), sub().opacity(0, 0.15));
});
