import {
  type AnimationPlaybackControls,
  animate,
  type MotionValue,
  type ValueAnimationTransition,
} from 'motion/react';

// How the SegmentedControl thumb moves: a pointer pick glides on a spring with
// no bounce (0.25s); reduced motion fades in at the new segment in `fast`.
const GLIDE = { type: 'spring', visualDuration: 0.25, bounce: 0 } as const;
const FADE = { duration: 0.1, ease: [0.25, 0.1, 0.25, 1] } as const;

export interface ThumbValues {
  x: MotionValue<number>;
  width: MotionValue<number>;
  opacity: MotionValue<number>;
}

// Two Motion behaviours shape this.
//
// 1. Values that belong to an element run their transform and opacity as
//    browser animations but their width on the page's frame loop. The two then
//    finish on different frames and can paint one segment's position with the
//    other's width, and a retarget can leave a browser animation pulling the
//    fill back to the old pick. The thumb's values belong to no element, so
//    they all run on the frame loop and each frame paints the position and the
//    width from the same moment.
//
// 2. A stray completion after a retarget. When a new animation starts on a
//    value after the old one's end time but before its last frame, stopping
//    the old one finishes it, and its completion then clears the new one from
//    the value. value.stop() and value.jump() no longer reach the new
//    animation, and it keeps writing its target over a later jump, hide or
//    unmount. So the thumb keeps the controls each animate() returns and, before
//    every change, stops one itself only when its value no longer holds it. An
//    animation the value still holds is left to the value, as before.
export function createThumbMotion({ x, width, opacity }: ThumbValues) {
  const held = new Map<MotionValue<number>, AnimationPlaybackControls>();

  function start(
    value: MotionValue<number>,
    target: number,
    transition: ValueAnimationTransition<number>,
  ) {
    const controls = animate(value, target, transition);
    // A skipped animation (skipAnimations, a zero duration) leaves nothing running.
    if (value.isAnimating()) held.set(value, controls);
    return controls;
  }

  function release() {
    for (const [value, controls] of held) {
      if (!value.isAnimating() && controls.state === 'running') controls.stop();
    }
    held.clear();
  }

  return {
    /** Glides to the place from where the thumb is. Returns the position's controls. */
    glide(targetX: number, targetWidth: number) {
      release();
      opacity.jump(1);
      // Started together, so both read the same frame time.
      const controls = start(x, targetX, GLIDE);
      start(width, targetWidth, GLIDE);
      return controls;
    },
    /**
     * Writes the place now and stops a running glide, so the frame a
     * ResizeObserver runs in paints the new place.
     */
    jump(targetX: number, targetWidth: number) {
      release();
      x.jump(targetX);
      width.jump(targetWidth);
      opacity.jump(1);
    },
    /** Writes the place now and fades the thumb in there. Returns the fade's controls. */
    fade(targetX: number, targetWidth: number) {
      release();
      x.jump(targetX);
      width.jump(targetWidth);
      opacity.jump(0);
      return start(opacity, 1, FADE);
    },
    /** Hides the thumb where it is. */
    hide() {
      release();
      x.stop();
      width.stop();
      opacity.jump(0);
    },
    /** Stops everything still running, for unmounting. */
    stop() {
      release();
      x.stop();
      width.stop();
      opacity.stop();
    },
  };
}
