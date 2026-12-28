import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Standalone themes must never register a site-wide Service Worker: the host
 * serves a self-unregistering reset script at `/sw.js` instead. These tests
 * guard the no-op contract of `sw-register.ts`.
 */
describe("standalone theme sw-register stub", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        register: vi.fn(),
        getRegistrations: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        controller: null,
      },
    });
    vi.stubGlobal("location", {
      ...window.location,
      reload: vi.fn(),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("does not register /sw.js or /notify-sw.js", async () => {
    const {
      registerProductionSW,
      registerSW,
      peekSystemNotifyRegistration,
      hasPendingAppUpdate,
    } = await import("./sw-register");
    await registerProductionSW();
    await registerSW();

    expect(navigator.serviceWorker.register).not.toHaveBeenCalled();
    expect(peekSystemNotifyRegistration()).toBeNull();
    expect(hasPendingAppUpdate()).toBe(false);
  });

  it("reports no pending app update", async () => {
    const { hasPendingAppUpdate } = await import("./sw-register");
    expect(hasPendingAppUpdate()).toBe(false);
  });

  it("reloads immediately on applyUpdate without waiting for a worker", async () => {
    const { applyUpdate } = await import("./sw-register");

    await applyUpdate();

    expect(window.location.reload).toHaveBeenCalledOnce();
  });
});
