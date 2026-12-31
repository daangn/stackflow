import type {
  InferActivityParams,
  RegisteredActivityName,
} from "@stackflow/config";
import { useActivity } from "./activity/useActivity";

/**
 * Returns the current activity's params as a stable reference.
 * Uses `useActivity(selector)` internally so the returned params object does
 * not change identity during push/pop animations — only when the params
 * themselves actually change.
 */
export function useActivityParams<
  ActivityName extends RegisteredActivityName,
>(): InferActivityParams<ActivityName> {
  return useActivity((a) => a.params) as InferActivityParams<ActivityName>;
}
