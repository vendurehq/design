import { mergeProps } from '@base-ui/react/merge-props';
import * as React from 'react';

type ToggleHandlers = Pick<
  React.ComponentProps<'span'>,
  'onKeyDownCapture' | 'onPointerDownCapture' | 'onBlurCapture'
>;

// Base UI forwards both a pointer click and Space through a hidden input
// with click detail 0. Read the original event before that handoff. Focus
// alone cannot tell how an already focused control was activated.
export function toggleMotionProps({
  onKeyDownCapture,
  onPointerDownCapture,
  onBlurCapture,
}: ToggleHandlers): ToggleHandlers {
  return mergeProps<'span'>(
    {
      onKeyDownCapture(event) {
        if (event.key === ' ' || event.key === 'Enter') event.currentTarget.dataset.keyToggle = '';
      },
      onPointerDownCapture(event) {
        delete event.currentTarget.dataset.keyToggle;
      },
      onBlurCapture(event) {
        delete event.currentTarget.dataset.keyToggle;
      },
    },
    { onKeyDownCapture, onPointerDownCapture, onBlurCapture },
  );
}

type UserToggleMotion = {
  /** The `checked` value seen on the last render. */
  checked: boolean;
  /** The user changed the value since the last `checked` change. */
  userToggled: boolean;
  /** The last `checked` change came from the user. */
  animate: boolean;
};

/**
 * Settles one render. A `checked` value that changed after the user toggled
 * the control moves with motion. A change with no user toggle before it (data
 * that loads, a form reset, another control) does not. Until the first change
 * there is nothing to move from, so `animate` stays false.
 */
export function settleUserToggleMotion(
  state: UserToggleMotion,
  checked: boolean,
): UserToggleMotion {
  if (state.checked === checked) return state;
  return { checked, userToggled: false, animate: state.userToggled };
}

/**
 * Tracks user changes to distinguish them from programmatic updates.
 * The Switch separately skips transitions when toggleMotionProps marks
 * keyboard activation.
 *
 * Call `markUserToggled` from `onCheckedChange`: it runs before the page sets
 * the new `checked`, so the next render sees the toggle first. An uncontrolled
 * control (`checked` is undefined) always uses the user interaction styles.
 */
export function useUserToggleMotion(checked: boolean | undefined) {
  const controlled = checked !== undefined;
  const state = React.useRef<UserToggleMotion>({
    checked: checked ?? false,
    userToggled: false,
    animate: false,
  });
  state.current = settleUserToggleMotion(state.current, checked ?? false);
  const markUserToggled = React.useCallback(() => {
    state.current = { ...state.current, userToggled: true };
  }, []);
  return {
    animate: !controlled || state.current.animate,
    markUserToggled,
  };
}
