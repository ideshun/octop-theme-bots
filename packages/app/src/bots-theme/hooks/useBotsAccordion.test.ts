import { describe, expect, it, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { botsAccordionStorageKey, useBotsAccordion } from "./useBotsAccordion";

describe("useBotsAccordion", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("initializes with the active agent expanded when storage is empty", () => {
    const { result } = renderHook(() => useBotsAccordion(5, "bot-1"));
    expect(result.current.isExpanded("bot-1")).toBe(true);
    expect(result.current.allCollapsed).toBe(false);
  });

  it("collapses all bots immediately and restores previous expanded set on second toggle", () => {
    const { result } = renderHook(() => useBotsAccordion(5, "bot-1"));

    act(() => {
      result.current.expandBot("bot-2");
    });
    expect(result.current.isExpanded("bot-1")).toBe(true);
    expect(result.current.isExpanded("bot-2")).toBe(true);

    // One-click Collapse All
    act(() => {
      result.current.toggleCollapseAll("bot-1");
    });
    expect(result.current.allCollapsed).toBe(true);
    expect(result.current.isExpanded("bot-1")).toBe(false);
    expect(result.current.isExpanded("bot-2")).toBe(false);
    expect(localStorage.getItem(botsAccordionStorageKey(5))).toBe("[]");

    // Clicking again restores the previously expanded bots
    act(() => {
      result.current.toggleCollapseAll("bot-3");
    });
    expect(result.current.allCollapsed).toBe(false);
    expect(result.current.isExpanded("bot-1")).toBe(true);
    expect(result.current.isExpanded("bot-2")).toBe(true);
  });

  it("expands fallback active bot when restoring without prior snapshot", () => {
    localStorage.setItem(botsAccordionStorageKey(9), "[]");
    const { result } = renderHook(() => useBotsAccordion(9, "bot-active"));

    expect(result.current.allCollapsed).toBe(true);

    act(() => {
      result.current.toggleCollapseAll("bot-active");
    });
    expect(result.current.allCollapsed).toBe(false);
    expect(result.current.isExpanded("bot-active")).toBe(true);
  });
});
