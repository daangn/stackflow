import type { Stack } from "@stackflow/core";
import compare from "react-fast-compare";
import { useContext, useRef } from "react";

import { StackContext } from "./StackProvider";

type SelectorCache<T> = { stack: Stack; slice: T } | null;

/**
 * Get overall stack state.
 *
 * When called without arguments, returns the full `Stack` object.
 *
 * When called with a selector, returns a **stable** slice of the stack with
 * the same deep-equality caching as `useActivity(selector)`: the returned
 * reference is reused across renders when the selected value has not changed,
 * keeping `useMemo` dependency arrays and `React.memo` children stable.
 *
 * @example
 * const stack = useStack();
 *
 * @example
 * const globalTransitionState = useStack((s) => s.globalTransitionState);
 */
export function useStack(): Stack;
export function useStack<T>(selector: (stack: Stack) => T): T;
export function useStack<T>(selector?: (stack: Stack) => T): Stack | T {
  const stack = useContext(StackContext);
  const cacheRef = useRef<SelectorCache<T>>(null);

  if (!selector) {
    return stack;
  }

  const prev = cacheRef.current;

  if (prev !== null && prev.stack === stack) {
    return prev.slice;
  }

  const nextSlice = selector(stack);

  if (prev !== null && compare(prev.slice, nextSlice)) {
    cacheRef.current = { stack, slice: prev.slice };
    return prev.slice;
  }

  cacheRef.current = { stack, slice: nextSlice };
  return nextSlice;
}
