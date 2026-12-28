import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(process.cwd(), "src/styles/layout.css"), "utf8");

describe("bots workspace dark surfaces", () => {
  it("defines --bots-* surfaces globally so portaled Sheets inherit dark mode", () => {
    const rootBlock = css.match(/:root\s*\{([^}]*)\}/)?.[1] ?? "";
    const darkBlock =
      css.match(/html\[data-theme="dark"\],\s*\.dark\s*\{([^}]*)\}/)?.[1] ?? "";

    for (const name of [
      "--bots-sidebar-surface",
      "--bots-stage-surface",
      "--bots-inspector-surface",
      "--bots-feature-surface",
    ]) {
      expect(rootBlock).toContain(`${name}:`);
      expect(darkBlock).toMatch(new RegExp(`${name}: #1[14]`));
    }
  });

  it("uses semantic token fallbacks instead of hardcoded light colors", () => {
    expect(css).not.toMatch(/var\(--bots-[a-z-]+-surface,\s*#fafafa\)/);
    expect(css).toContain("var(--bots-sidebar-surface, var(--sidebar, #fafafa))");
    expect(css).toContain("var(--bots-inspector-surface, var(--card, #fafafa))");
  });
});
