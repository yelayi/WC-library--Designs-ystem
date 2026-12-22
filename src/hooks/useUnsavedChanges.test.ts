import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  useUnsavedChanges,
  setSuppressBeforeUnload,
} from "./useUnsavedChanges";

describe("useUnsavedChanges", () => {
  beforeEach(() => {
    setSuppressBeforeUnload(false);
  });

  afterEach(() => {
    setSuppressBeforeUnload(false);
  });

  it("prevents unload when dirty and not suppressed", () => {
    renderHook(() => useUnsavedChanges(true));

    const event = new Event("beforeunload", { cancelable: true });
    const preventSpy = vi.spyOn(event, "preventDefault");
    window.dispatchEvent(event);

    expect(preventSpy).toHaveBeenCalledTimes(1);
  });

  it("skips beforeunload prompt when suppressed and restores when cleared", () => {
    renderHook(() => useUnsavedChanges(true));

    setSuppressBeforeUnload(true);
    const suppressedEvent = new Event("beforeunload", { cancelable: true });
    const suppressedSpy = vi.spyOn(suppressedEvent, "preventDefault");
    window.dispatchEvent(suppressedEvent);
    expect(suppressedSpy).not.toHaveBeenCalled();

    setSuppressBeforeUnload(false);
    const restoredEvent = new Event("beforeunload", { cancelable: true });
    const restoredSpy = vi.spyOn(restoredEvent, "preventDefault");
    window.dispatchEvent(restoredEvent);
    expect(restoredSpy).toHaveBeenCalledTimes(1);
  });

  it("guards requestLeave with modal confirmation when dirty", () => {
    const onLeave = vi.fn();
    const { result } = renderHook(() => useUnsavedChanges(true));

    act(() => {
      result.current.requestLeave(onLeave);
    });
    expect(result.current.showModal).toBe(true);
    expect(onLeave).not.toHaveBeenCalled();

    act(() => {
      result.current.handleCancel();
    });
    expect(result.current.showModal).toBe(false);
    expect(onLeave).not.toHaveBeenCalled();

    act(() => {
      result.current.requestLeave(onLeave);
    });
    act(() => {
      result.current.handleConfirm();
    });
    expect(result.current.showModal).toBe(false);
    expect(onLeave).toHaveBeenCalledTimes(1);
  });
});
