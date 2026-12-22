import { describe, expect, it, afterEach } from "vitest";
import {
  hasNestedOverlayOpen,
  isChatRoutePath,
  isFullscreenSettingsPath,
  parseChatRouteParams,
  shouldCloseSettingsModalOnEscape,
} from "./useBotsModalRoute";

describe("useBotsModalRoute helpers", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("identifies chat routes vs settings/console routes", () => {
    expect(isChatRoutePath("/")).toBe(true);
    expect(isChatRoutePath("/chat")).toBe(true);
    expect(isChatRoutePath("/chat/agent-1")).toBe(true);
    expect(isChatRoutePath("/chat/agent-1/thread-2")).toBe(true);

    expect(isChatRoutePath("/admin/models")).toBe(false);
    expect(isChatRoutePath("/experts")).toBe(false);
    expect(isChatRoutePath("/workbench/terminal")).toBe(false);
    expect(isChatRoutePath("/apps/octop-board/board")).toBe(false);
  });

  it("parses chat agentId and threadId from path cleanly", () => {
    expect(parseChatRouteParams("/chat")).toEqual({
      agentId: undefined,
      threadId: undefined,
    });
    expect(parseChatRouteParams("/chat/bot%20a")).toEqual({
      agentId: "bot a",
      threadId: undefined,
    });
    expect(parseChatRouteParams("/chat/bot-1/thread-99")).toEqual({
      agentId: "bot-1",
      threadId: "thread-99",
    });
  });

  it("flags fullscreen settings routes inside SettingsConsoleModal", () => {
    expect(isFullscreenSettingsPath("/workbench")).toBe(true);
    expect(isFullscreenSettingsPath("/workbench/terminal")).toBe(true);
    expect(isFullscreenSettingsPath("/remote-desktop/phone")).toBe(true);
    expect(isFullscreenSettingsPath("/apps/octop-board/main")).toBe(true);
    expect(isFullscreenSettingsPath("/admin/models")).toBe(false);
    expect(isFullscreenSettingsPath("/chat/bot-1")).toBe(false);
  });

  it("prevents Escape from closing SettingsConsoleModal when a nested overlay is open", () => {
    // Only SettingsConsoleModal itself is open
    const modal = document.createElement("div");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("data-bots-settings-modal", "true");
    document.body.appendChild(modal);

    expect(hasNestedOverlayOpen(document)).toBe(false);
    expect(
      shouldCloseSettingsModalOnEscape(
        { key: "Escape", defaultPrevented: false },
        document,
      ),
    ).toBe(true);

    // Mount a nested @octop/ui dialog above SettingsConsoleModal
    const nested = document.createElement("div");
    nested.setAttribute("data-slot", "dialog-content");
    document.body.appendChild(nested);

    expect(hasNestedOverlayOpen(document)).toBe(true);
    expect(
      shouldCloseSettingsModalOnEscape(
        { key: "Escape", defaultPrevented: false },
        document,
      ),
    ).toBe(false);

    // Hidden nested node should not block Escape
    nested.setAttribute("aria-hidden", "true");
    expect(hasNestedOverlayOpen(document)).toBe(false);
    expect(
      shouldCloseSettingsModalOnEscape(
        { key: "Escape", defaultPrevented: false },
        document,
      ),
    ).toBe(true);
  });
});
