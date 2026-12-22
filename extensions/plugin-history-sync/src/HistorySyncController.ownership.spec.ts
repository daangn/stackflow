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

function mountedAppWithOlderEntry(
  name: string,
  pathname: string,
  olderOrdinal = 1,
) {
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
  const foreign = activity(name);
  replaceState({
    history,
    pathname: "/before/",
    state: { activity: foreign, ordinal: Math.max(olderOrdinal - 1, 0) },
  });
  pushState({
    history,
    pathname,
    state: { activity: foreign, ordinal: olderOrdinal },
  });
  pushState({
    history,
    pathname: "/app/home/",
    state: { activity: home, ordinal: 0 },
  });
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
    makePath: (name) => (name === "Home" ? "/app/home/" : "/app/live-record/"),
  });
  controller.start();
  return { controller, history, push, stack };
}

describe("HistorySyncController browser entry ownership", () => {
  it("does not dispatch an activity registered by the previous stack", () => {
    const { history, push } = mountedAppWithOlderEntry(
      "TeamSelect",
      "/auth/team-select/",
    );
    history.go(-1);
    expect(push).not.toHaveBeenCalled();
    expect(history.location.pathname).toBe("/auth/team-select/");
  });

  it.each([
    ["replace", 0, 1],
    ["push", 0, 2],
    ["go", 1, 1],
  ])(
    "does not call history.%s while on a foreign entry",
    (_, ordinal, count) => {
      const { controller, history, stack } = mountedAppWithOlderEntry(
        "TeamSelect",
        "/auth/team-select/",
        ordinal,
      );

      history.back();
      expect(history.location.pathname).toBe("/auth/team-select/");

      if (count === 2) {
        stack.activities.push(activity("LiveRecord"));
      }
      stack.globalTransitionState = "idle";
      const index = history.index;
      const location = history.location;
      const mutate = [
        jest.spyOn(history, "push"),
        jest.spyOn(history, "replace"),
        jest.spyOn(history, "go"),
      ];

      controller.scheduleSync();

      for (const spy of mutate) {
        expect(spy).not.toHaveBeenCalled();
        spy.mockRestore();
      }
      expect(history.index).toBe(index);
      expect(history.location).toEqual(location);

      // Once back on a registered entry, normal synchronization resumes.
      history.forward();
      expect(history.location.pathname).toBe(
        count === 2 ? "/app/live-record/" : "/app/home/",
      );
    },
  );

  it("does not keep moving after a stack-driven POP lands on a foreign entry", () => {
    const { controller, history, stack } = mountedAppWithOlderEntry(
      "TeamSelect",
      "/auth/team-select/",
      7,
    );
    pushState({
      history,
      pathname: "/app/live-record/",
      state: { activity: activity("LiveRecord"), ordinal: 1 },
    });
    history.back();
    // Put the foreign entry immediately behind a local entry with ordinal 1.
    history.back();
    pushState({
      history,
      pathname: "/app/live-record/",
      state: { activity: activity("LiveRecord"), ordinal: 1 },
    });

    stack.globalTransitionState = "idle";
    const go = jest.spyOn(history, "go");
    controller.scheduleSync();

    expect(go).toHaveBeenCalledTimes(1);
    expect(go).toHaveBeenCalledWith(-1);
    expect(history.location.pathname).toBe("/auth/team-select/");
  });

  it("still dispatches a later-ordinal entry registered in the active stack", () => {
    const { history, push } = mountedAppWithOlderEntry(
      "LiveRecord",
      "/app/live-record/",
    );
    history.go(-1);
    expect(push).toHaveBeenCalledWith({
      activityId: "LiveRecord",
      activityName: "LiveRecord",
      activityParams: {},
    });
  });
});
