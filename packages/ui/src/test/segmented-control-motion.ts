// Runs the SegmentedControl thumb motion (lib/segmented-control-motion.ts) on
// the real motion library, against a frame clock this process controls, and
// prints what the motion values did as JSON. segmented-control.test.tsx runs it
// as a child process: the clock, the frame queue and HTMLElement are replaced
// here, before motion loads, and in no other process.
//
//   bun src/test/segmented-control-motion.ts [path to another copy of the module]
//
// Each case glides the thumb out, glides it back, lets the way back run for a
// few frames and then changes the thumb again (a jump, hide, unmount, a third
// glide). The way back starts at one of three moments: just after the way out's
// end time but before its last frame ("late"), halfway ("midway"), or after the
// way out has finished in a frame ("settled"). Times are in milliseconds.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const DT = 16;
let clock = 10_000;
let queue: FrameRequestCallback[] = [];
Object.defineProperty(performance, 'now', { value: () => clock, configurable: true });
globalThis.requestAnimationFrame = (callback) => queue.push(callback);
globalThis.cancelAnimationFrame = () => {};
// motion checks `instanceof HTMLElement` before it picks a browser animation;
// Bun has no DOM. Nothing is ever an instance of this class.
Object.defineProperty(globalThis, 'HTMLElement', {
  value: class HTMLElement {},
  configurable: true,
});

const fail = (message: string): never => {
  console.error(`setup: ${message}`);
  process.exit(3);
};
const turn = () => new Promise<void>((done) => setImmediate(done));

if (performance.now() !== clock) fail('the controlled clock is not in effect');
const { motionValue } = await import('motion/react');
const other = process.argv[2];
const { createThumbMotion }: typeof import('../lib/segmented-control-motion.ts') = await import(
  other ? pathToFileURL(resolve(other)).href : '../lib/segmented-control-motion.ts'
);

/** Delivers one frame at `time`; a callback queued during the frame waits for the next. */
async function frameAt(time: number) {
  clock = time;
  const callbacks = queue;
  queue = [];
  for (const callback of callbacks) {
    callback(time);
    await turn();
  }
  return callbacks.length;
}
const frame = () => frameAt(clock + DT);

async function settle() {
  for (let i = 0; queue.length > 0; i += 1) {
    if (i === 500) fail('the frame queue did not empty');
    await frame();
  }
}

function endOf(controls: { startTime: number | null; duration: number } | undefined) {
  const end = (controls?.startTime ?? Number.NaN) + (controls?.duration ?? Number.NaN) * 1000;
  if (!Number.isFinite(end)) fail('an animation has no finite start time and duration');
  return end;
}

type When = 'late' | 'midway' | 'settled';

/** Waits from an animation's start to the moment `when`, then turns the event loop once. */
async function wait(when: When, start: number, end: number) {
  if (when === 'midway') {
    while (clock + DT <= start + (end - start) / 2) await frame();
  } else if (when === 'late') {
    while (clock + DT <= end - 8) await frame();
    if (clock < end - 8) await frameAt(end - 8);
    clock = end + 4; // past the end time, with no frame delivered
  } else {
    await settle();
  }
  await turn();
}

async function scene() {
  await settle();
  clock += 1000;
  const x = motionValue(0);
  const width = motionValue(40);
  const opacity = motionValue(1);
  const changes = { x: 0, width: 0, opacity: 0 };
  x.on('change', () => changes.x++);
  width.on('change', () => changes.width++);
  opacity.on('change', () => changes.opacity++);
  const thumb = createThumbMotion({ x, width, opacity });
  const read = () => ({ x: x.get(), width: width.get(), opacity: opacity.get() });
  return { x, thumb, changes, read };
}

/** Frames until `deadline`; the clock moves on whether or not anything asked for a frame. */
type Reading = { x: number; width: number; opacity: number };

async function observe(deadline: number, read: () => Reading) {
  const seen: Reading[] = [];
  while (clock < deadline) {
    await frame();
    seen.push(read());
  }
  return seen;
}

type Interrupt = 'jump' | 'hide' | 'unmount' | 'glide';

async function glideCase(when: When, interrupt: Interrupt) {
  const { x, thumb, changes, read } = await scene();
  const out = thumb.glide(100, 60);
  if (queue.length === 0) fail('a glide did not ask for a frame');
  await wait(when, clock, endOf(out));
  const back = thumb.glide(0, 40);
  const backEnd = endOf(back); // fixed before anything stops it
  const from = x.get();
  for (let i = 0; i < 5; i += 1) await frame();
  const moved = x.get() < from;
  const before = read();
  let deadline = backEnd + 3 * DT;
  if (interrupt === 'jump') thumb.jump(50, 70);
  if (interrupt === 'hide') thumb.hide();
  if (interrupt === 'unmount') thumb.stop();
  if (interrupt === 'glide') deadline = Math.max(deadline, endOf(thumb.glide(200, 90)) + 3 * DT);
  const after = read();
  const counted = { ...changes }; // changes after the interrupt's own write
  const seen = await observe(deadline, read);
  return {
    name: `${when} ${interrupt}`,
    moved,
    before,
    after,
    steps: seen.length,
    changes: { x: changes.x - counted.x, width: changes.width - counted.width },
    // A reading away from where the thumb was put. Not counted for a glide.
    offPlace:
      interrupt === 'glide'
        ? null
        : seen.filter((s) => s.x !== after.x || s.width !== after.width).length,
    // A frame where the third glide moved back toward the second's target.
    backwards: seen.slice(1).filter((s, i) => {
      const previous = seen[i] as Reading;
      return s.x < previous.x || s.width < previous.width;
    }).length,
    final: seen.at(-1),
  };
}

async function fadeCase(when: When) {
  const { thumb, changes, read } = await scene();
  const first = thumb.fade(0, 40);
  await wait(when, clock, endOf(first));
  const second = thumb.fade(100, 60);
  const secondEnd = endOf(second);
  for (let i = 0; i < 2; i += 1) await frame();
  const moved = read().opacity > 0;
  thumb.hide();
  const after = read();
  const counted = { ...changes }; // changes after the hide's own write
  const seen = await observe(secondEnd + 3 * DT, read);
  return {
    name: `${when} fade then hide`,
    moved,
    after,
    steps: seen.length,
    changes: { opacity: changes.opacity - counted.opacity },
    offPlace: seen.filter((s) => s.opacity !== 0 || s.x !== after.x || s.width !== after.width)
      .length,
    final: seen.at(-1),
  };
}

const cases = [];
for (const when of ['late', 'midway', 'settled'] as const) {
  for (const interrupt of ['jump', 'hide', 'unmount', 'glide'] as const) {
    cases.push(await glideCase(when, interrupt));
  }
  cases.push(await fadeCase(when));
}
await settle();
console.log(JSON.stringify(cases));
