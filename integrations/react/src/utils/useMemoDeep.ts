import { useRef } from "react";
import compare from "react-fast-compare";

/**
 * Returns a stable reference to `next` by deep equality.
 * Updates the cached reference synchronously during render so that concurrent
 * re-renders (React 18 Strict Mode, interrupted renders) always see the latest
 * cached value instead of a stale one left by a deferred `useEffect`.
 */
export function useMemoDeep<T>(next: T) {
  const previousRef = useRef<T>(next);

  if (!compare(previousRef.current, next)) {
    previousRef.current = next;
  }

  return previousRef.current;
}
