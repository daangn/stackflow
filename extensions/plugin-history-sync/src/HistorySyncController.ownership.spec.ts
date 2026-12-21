import type { Activity, Stack } from "@stackflow/core";
import { createMemoryHistory } from "history";
import { HistorySyncController } from "./HistorySyncController";
import { pushState, replaceState } from "./historyState";

function activity(name: string): Activity {
  const enteredBy = {
    id: `event-${name}`,
    name: "Pushed" as const,
    eventDate: 0,
    activityId: name,
    activityName: name,
    activityParams: {},
  };
  return {
    id: name,
    name,
    transitionState: "enter-done",
    params: {},
    enteredBy,
    steps: [{ id: name, params: {}, enteredBy, zIndex: 0 }],
    isTop: true,
    isActive: true,
    isRoot: true,
    zIndex: 0,
  };
}

function mountedAppWithOlderEntry(name: string, pathname: string) {
  const history = createMemoryHistory();
  const home = activity("Home");
  const stack: Stack = {
    activities: [home],
    registeredActivities: [{ name: "Home" }, { name: "LiveRecord" }],
    events: [],
    // While a transition runs, inspect POP dispatch separately from re-stamping.
    globalTransitionState: "loading",
    transitionDuration: 0,
  };
  // Browser index increases across router transitions, independently of the
  // ordinals each Stackflow controller starts at for its own activities.
  replaceState({ history, pathname, state: { activity: activity(name), ordinal: 1 } });
  pushState({ history, pathname: "/app/home/", state: { activity: home, ordinal: 0 } });
  const push = jest.fn();
  const controller = new HistorySyncController({
    history,
    actions: {
      getStack: () => stack,
      push,
      stepPush: jest.fn(),
      pop: jest.fn(),
      stepPop: jest.fn(),
    },
    makePath: (name) => name === "Home" ? "/app/home/" : "/app/live-record/",
  });
  controller.start();
  return { history, push };
}

describe("HistorySyncController browser entry ownership", () => {
  it("does not dispatch an activity registered by the previous stack", () => {
    const { history, push } = mountedAppWithOlderEntry("TeamSelect", "/auth/team-select/");
    history.go(-1);
    expect(push).not.toHaveBeenCalled();
    expect(history.location.pathname).toBe("/auth/team-select/");
  });

  it("still dispatches a later-ordinal entry registered in the active stack", () => {
    const { history, push } = mountedAppWithOlderEntry("LiveRecord", "/app/live-record/");
    history.go(-1);
    expect(push).toHaveBeenCalledWith({
      activityId: "LiveRecord",
      activityName: "LiveRecord",
      activityParams: {},
    });
  });
});
