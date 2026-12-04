// Brand stripe wipe on a transparent ground: bars cover the frame at 0.35 s, then clear. Stagger 40 ms (animation-basics).
import {makeScene2D, Rect, Node} from '@motion-canvas/2d';
import {all, delay, range, makeRef, easeInCubic, easeOutCubic} from '@motion-canvas/core';
export default makeScene2D(function* (view) {
  view.fill(null);
  const cols = ['#27d7ff', '#b45cff', '#ffd23f', '#ff3355', '#05060d', '#27d7ff', '#b45cff'];
  const bars: Rect[] = [];
  view.add(<Node rotation={-18}>{range(7).map((i) => <Rect ref={makeRef(bars, i)} x={-2600} y={-720 + i * 240} width={2700} height={250} fill={cols[i]} />)}</Node>);
  yield* all(...bars.map((b, i) => delay(i * 0.04, b.x(0, 0.32, easeOutCubic))));
  yield* all(...bars.map((b, i) => delay(i * 0.04, b.x(2700, 0.32, easeInCubic))));
});
