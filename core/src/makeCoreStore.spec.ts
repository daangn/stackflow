import { makeEvent } from "./event-utils";
import type { StackflowPlugin } from "./interfaces";
import { makeCoreStore } from "./makeCoreStore";
import { last } from "./utils";

const SECOND = 1000;
const MINUTE = 60 * SECOND;

let dt = 0;

const enoughPastTime = () => {
  dt += 1;
  return new Date(Date.now() - MINUTE).getTime() + dt;
};

test("makeCoreStore - beforePush 훅이 정상적으로 동작합니다", () => {
  const onBeforePush = jest.fn();
  const otherHook = jest.fn();

  const { actions } = makeCoreStore({
    initialEvents: [
      makeEvent("Initialized", {
        transitionDuration: 350,
        eventDate: enoughPastTime(),
      }),
      makeEvent("ActivityRegistered", {
        activityName: "hello",
        eventDate: enoughPastTime(),
      }),
      makeEvent("Pushed", {
        activityId: "a1",
        activityName: "hello",
        activityParams: {},
        eventDate: enoughPastTime(),
      }),
    ],
    plugins: [
      () => ({
        key: "test",
        onBeforePush,
        onBeforeReplace: otherHook,
        onBeforePop: otherHook,
      }),
    ],
  });

  actions.push({
    activityId: "a2",
    activityName: "hello",
    activityParams: {},
  });

  expect(onBeforePush).toHaveBeenCalledTimes(1);
  expect(otherHook).toHaveBeenCalledTimes(0);
});

test("makeCoreStore - Pushed 훅이 정상적으로 작동합니다", () => {
  const onPushed = jest.fn();
  const otherHook = jest.fn();

  const { actions } = makeCoreStore({
    initialEvents: [
      makeEvent("Initialized", {
        transitionDuration: 350,
        eventDate: enoughPastTime(),
      }),
      makeEvent("ActivityRegistered", {
        activityName: "hello",
        eventDate: enoughPastTime(),
      }),
      makeEvent("Pushed", {
        activityId: "a1",
        activityName: "hello",
        activityParams: {},
        eventDate: enoughPastTime(),
      }),
    ],
    plugins: [
      () => ({
        key: "test",
        onPushed,
        onReplaced: otherHook,
        onPopped: otherHook,
      }),
    ],
  });

  actions.push({
    activityId: "a2",
    activityName: "hello",
    activityParams: {},
  });

  const stack = actions.getStack();

  expect(last(stack.activities)?.id).toEqual("a2");
  expect(onPushed).toHaveBeenCalledTimes(1);
  expect(otherHook).toHaveBeenCalledTimes(0);
});

test("makeCoreStore - onBeforePush 훅에서 preventDefault가 호출되면, 기본 동작을 멈춥니다", () => {
  const onBeforePush: ReturnType<StackflowPlugin>["onBeforePush"] = jest.fn(
    ({ actions }) => {
      actions.preventDefault();
    },
  );
  const onPushed = jest.fn();
  const otherHook = jest.fn();

  const { actions } = makeCoreStore({
    initialEvents: [
      makeEvent("Initialized", {
        transitionDuration: 350,
        eventDate: enoughPastTime(),
      }),
      makeEvent("ActivityRegistered", {
        activityName: "hello",
        eventDate: enoughPastTime(),
      }),
      makeEvent("Pushed", {
        activityId: "a1",
        activityName: "hello",
        activityParams: {},
        eventDate: enoughPastTime(),
      }),
    ],
    plugins: [
      () => ({
        key: "test",
        onBeforePush,
        onBeforeReplace: otherHook,
        onBeforePop: otherHook,
        onPushed,
        onReplaced: otherHook,
        onPopped: otherHook,
      }),
    ],
  });

  actions.push({
    activityId: "a2",
    activityName: "hello",
    activityParams: {},
  });

  const stack = actions.getStack();

  expect(last(stack.activities)?.id).toEqual("a1");
  expect(onBeforePush).toHaveBeenCalledTimes(1);
  expect(onPushed).toHaveBeenCalledTimes(0);
  expect(otherHook).toHaveBeenCalledTimes(0);
});

test("makeCoreStore - subscribe에 등록하면, 스택 상태 변경이 있을때 호출됩니다", async () => {
  const listener1 = jest.fn();
  const listener2 = jest.fn();
  const listener3 = jest.fn();

  const { actions, subscribe } = makeCoreStore({
    initialEvents: [
      makeEvent("Initialized", {
        transitionDuration: 150,
        eventDate: enoughPastTime(),
      }),
      makeEvent("ActivityRegistered", {
        activityName: "hello",
        eventDate: enoughPastTime(),
      }),
      makeEvent("Pushed", {
        activityId: "a1",
        activityName: "hello",
        activityParams: {},
        eventDate: enoughPastTime(),
      }),
    ],
    plugins: [],
  });

  subscribe(listener1);
  const dispose = subscribe(listener2);
  subscribe(listener3);

  dispose();

  actions.push({
    activityId: "a2",
    activityName: "hello",
    activityParams: {},
  });

  expect(listener1).toHaveBeenCalledTimes(1);
  expect(listener2).toHaveBeenCalledTimes(0);
  expect(listener3).toHaveBeenCalledTimes(1);

  await new Promise((res) => {
    setTimeout(res, 300);
  });

  expect(listener1).toHaveBeenCalledTimes(2);
  expect(listener2).toHaveBeenCalledTimes(0);
  expect(listener3).toHaveBeenCalledTimes(2);
});

test("makeCoreStore - onBeforePush 훅에서 overrideActionParams로 기존 actionParams를 덮어쓸 수 있습니다", () => {
  const onBeforePush: ReturnType<StackflowPlugin>["onBeforePush"] = ({
    actions,
    actionParams,
  }) => {
    actions.overrideActionParams({
      ...actionParams,
      activityParams: {
        ...actionParams.activityParams,
        hello: "2",
      },
    });
  };

  const { actions } = makeCoreStore({
    initialEvents: [
      makeEvent("Initialized", {
        transitionDuration: 350,
        eventDate: enoughPastTime(),
      }),
      makeEvent("ActivityRegistered", {
        activityName: "hello",
        eventDate: enoughPastTime(),
      }),
      makeEvent("Pushed", {
        activityId: "a1",
        activityName: "hello",
        activityParams: {},
        eventDate: enoughPastTime(),
      }),
    ],
    plugins: [
      () => ({
        key: "test",
        onBeforePush,
      }),
    ],
  });

  actions.push({
    activityId: "a2",
    activityName: "hello",
    activityParams: {
      hello: "1",
    },
  });

  const stack = actions.getStack();

  expect(last(stack.activities)?.id).toEqual("a2");
  expect(last(stack.activities)?.params?.hello).toEqual("2");
});

test("makeCoreStore - subscribe에 등록한 이후에 아무 Event가 없는 경우 리스너가 호출되지 않습니다", async () => {
  const listener1 = jest.fn();

  const { actions, subscribe } = makeCoreStore({
    initialEvents: [
      makeEvent("Initialized", {
        transitionDuration: 150,
        eventDate: enoughPastTime(),
      }),
      makeEvent("ActivityRegistered", {
        activityName: "hello",
        eventDate: enoughPastTime(),
      }),
      makeEvent("Pushed", {
        activityId: "a1",
        activityName: "hello",
        activityParams: {},
        eventDate: enoughPastTime(),
      }),
    ],
    plugins: [],
  });

  subscribe(listener1);

  expect(listener1).toHaveBeenCalledTimes(0);
});

test("makeCoreStore - queued event 없이 resume해도 Stack이 재개됩니다", () => {
  const onResumed = jest.fn();

  const { actions, pullEvents } = makeCoreStore({
    initialEvents: [
      makeEvent("Initialized", {
        transitionDuration: 150,
        eventDate: enoughPastTime(),
      }),
      makeEvent("ActivityRegistered", {
        activityName: "hello",
        eventDate: enoughPastTime(),
      }),
      makeEvent("Pushed", {
        activityId: "a1",
        activityName: "hello",
        activityParams: {},
        eventDate: enoughPastTime(),
      }),
    ],
    plugins: [
      () => ({
        key: "test",
        onResumed,
      }),
    ],
  });

  actions.pause();

  expect(actions.getStack().globalTransitionState).toBe("paused");
  expect(actions.getStack().pausedEvents).toBeUndefined();

  actions.resume();

  expect(actions.getStack().globalTransitionState).toBe("idle");
  expect(onResumed).toHaveBeenCalledTimes(1);
  expect(last(pullEvents())?.name).toBe("Resumed");

  actions.push({
    activityId: "a2",
    activityName: "hello",
    activityParams: {},
  });

  expect(last(actions.getStack().activities)?.id).toBe("a2");
});

test.each([
  { state: "loading", pushAge: 50, paused: false, settled: "idle" },
  { state: "paused", pushAge: 50, paused: true, settled: "paused" },
  { state: "idle", pushAge: 500, paused: false, settled: "idle" },
])(
  "makeCoreStore - restores and advances a snapshot in $state state",
  ({ state, pushAge, paused, settled }) => {
    jest.useFakeTimers();
    try {
      const now = Date.parse("2026-01-01T00:00:00Z");
      jest.setSystemTime(now);
      const { actions, init } = makeCoreStore({
        initialEvents: [
          makeEvent("Initialized", {
            transitionDuration: 350,
            eventDate: now - SECOND,
          }),
          makeEvent("ActivityRegistered", {
            activityName: "hello",
            eventDate: now - SECOND + 1,
          }),
        ],
        plugins: [
          () => ({
            key: "snapshot-provider",
            provideSnapshot: () => ({
              $schema: "stackflow.snapshot.v1",
              events: [
                makeEvent("Pushed", {
                  activityId: "a1",
                  activityName: "hello",
                  activityParams: {},
                  eventDate: now - pushAge,
                }),
                ...(paused
                  ? [makeEvent("Paused", { eventDate: now - 25 })]
                  : []),
              ],
            }),
          }),
        ],
      });

      init();
      expect(actions.getStack().globalTransitionState).toBe(state);
      jest.advanceTimersByTime(400);
      expect(actions.getStack().globalTransitionState).toBe(settled);
      if (settled === "idle") {
        expect(actions.getStack().activities[0].transitionState).toBe(
          "enter-done",
        );
      }
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  },
);
