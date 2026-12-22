import { describe, expect, it, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  primaryBotStorageKey,
  readPrimaryBotId,
  usePrimaryBot,
  writePrimaryBotId,
} from "./usePrimaryBot";

describe("usePrimaryBot", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("scopes storage key per user", () => {
    expect(primaryBotStorageKey(42)).toBe(
      "octop:bots-theme:u:42:primary-agent-id",
    );
    expect(primaryBotStorageKey(null)).toBe(
      "octop:bots-theme:u:anon:primary-agent-id",
    );
  });

  it("persists and clears primaryAgentId per user", () => {
    writePrimaryBotId(7, "agent-super");
    expect(readPrimaryBotId(7)).toBe("agent-super");
    expect(readPrimaryBotId(8)).toBeNull();

    writePrimaryBotId(7, null);
    expect(readPrimaryBotId(7)).toBeNull();
  });

  it("toggles primary bot and stays in sync across hook instances", () => {
    const first = renderHook(() => usePrimaryBot(10));
    const second = renderHook(() => usePrimaryBot(10));

    expect(first.result.current.primaryAgentId).toBeNull();

    act(() => {
      first.result.current.togglePrimaryAgent("bot-alpha");
    });

    expect(first.result.current.primaryAgentId).toBe("bot-alpha");
    expect(first.result.current.isPrimaryBot("bot-alpha")).toBe(true);
    expect(second.result.current.primaryAgentId).toBe("bot-alpha");

    act(() => {
      second.result.current.togglePrimaryAgent("bot-alpha");
    });

    expect(first.result.current.primaryAgentId).toBeNull();
    expect(second.result.current.isPrimaryBot("bot-alpha")).toBe(false);
  });
});
