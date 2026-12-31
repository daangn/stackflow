import type { Activity } from "@stackflow/core";
import compare from "react-fast-compare";
import { useContext, useRef } from "react";

import { ActivityContext } from "./ActivityProvider";

type SelectorCache<T> = { activity: Activity; slice: T } | null;

/**
 * Get current activity state.
 *
 * When called without arguments, returns the full `Activity` object (same
 * behaviour as before).
 *
 * When called with a selector, returns a **stable** slice of the activity.
 * The selector result is cached and re-used as long as the selected value is
 * deeply equal to the previous one — even when unrelated fields such as
 * `transitionState` change during a 60 fps push/pop animation.  This keeps
 * `useMemo` dependency arrays and `React.memo` children stable, avoiding
 * unnecessary re-work inside activity components.
 *
 * @example
 * // Re-renders whenever any activity field changes (original behaviour)
 * const activity = useActivity();
 *
 * @example
 * // useMemo deps / React.memo children are stable during animation
 * const params = useActivity((a) => a.params);
 */
export function useActivity(): Activity;
export function useActivity<T>(selector: (activity: Activity) => T): T;
export function useActivity<T>(
  selector?: (activity: Activity) => T,
): Activity | T {
  const activity = useContext(ActivityContext);
  const cacheRef = useRef<SelectorCache<T>>(null);

  if (!selector) {
    return activity;
  }

  const prev = cacheRef.current;

  // Fast path: same activity reference → slice cannot have changed
  if (prev !== null && prev.activity === activity) {
    return prev.slice;
  }

  const nextSlice = selector(activity);

  // Deep equality: return the previous stable slice reference when unchanged.
  // This is the same caching strategy used in the Zustand `getSnapshot` fix —
  // avoid propagating a new reference when the selected value is equivalent.
  if (prev !== null && compare(prev.slice, nextSlice)) {
    cacheRef.current = { activity, slice: prev.slice };
    return prev.slice;
  }

  cacheRef.current = { activity, slice: nextSlice };
  return nextSlice;
}
