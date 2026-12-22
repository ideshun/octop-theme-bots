import { describe, expect, it } from "vitest";
import {
  appendFileMentions,
  appendQuoteSnippet,
  appendSkillSlash,
  formatQuoteSnippetBlock,
  normalizeUniqueWorkspacePaths,
  parseDraggedPaths,
  serializeDraggedPaths,
} from "./composerUtils";

describe("composer bridge drag payload", () => {
  it("serializes normalized unique paths and parses only valid string arrays", () => {
    const serialized = serializeDraggedPaths([
      "/src//a.ts",
      "src\\b.ts",
      "src/a.ts",
      "  ",
      "./src/c.ts",
    ]);
    expect(JSON.parse(serialized)).toEqual([
      "src/a.ts",
      "src/b.ts",
      "./src/c.ts",
    ]);
    expect(parseDraggedPaths(serialized)).toEqual([
      "src/a.ts",
      "src/b.ts",
      "./src/c.ts",
    ]);
    expect(parseDraggedPaths('["/a.md", 7, null, "a.md"]')).toEqual(["a.md"]);
    expect(parseDraggedPaths("not-json")).toEqual([]);
    expect(parseDraggedPaths('{"path":"a.md"}')).toEqual([]);
    expect(parseDraggedPaths(null)).toEqual([]);
  });
});

describe("non-destructive composer insertion", () => {
  it("normalizes paths and deduplicates input without dropping existing mentions", () => {
    expect(normalizeUniqueWorkspacePaths(["/a.md", "a.md", "\\b.md"])).toEqual([
      "a.md",
      "b.md",
    ]);

    const result = appendFileMentions(
      "Review @src/a.ts now",
      ["/src/a.ts", "src/b.ts"],
      7,
    );
    expect(result.nextText).toBe("Review @src/b.ts @src/a.ts now");
    expect(result.added).toEqual(["src/b.ts"]);
    expect(result.cursor).toBe(17);
  });

  it("inserts at the cursor with exactly the required surrounding whitespace", () => {
    const middle = appendFileMentions("before after", ["src/a.ts"], 7);
    expect(middle.nextText).toBe("before @src/a.ts after");
    expect(middle.nextText.slice(0, middle.cursor)).toBe("before @src/a.ts ");

    const end = appendFileMentions("draft", ["src/a.ts"]);
    expect(end.nextText).toBe("draft @src/a.ts ");
    expect(end.cursor).toBe(end.nextText.length);

    const duplicate = appendFileMentions("draft @src/a.ts ", ["src/a.ts"]);
    expect(duplicate.nextText).toBe("draft @src/a.ts ");
    expect(duplicate.added).toEqual([]);
  });

  it("formats quote blocks with normalized path, exact line range, language, and safe fences", () => {
    expect(
      formatQuoteSnippetBlock({
        text: "const answer = 42;",
        filePath: "/src//answer.ts",
        startLine: 12,
        endLine: 12,
        language: "typescript",
      }),
    ).toBe(
      "> `@src/answer.ts` (L12)\n```typescript\nconst answer = 42;\n```\n",
    );

    expect(
      formatQuoteSnippetBlock({
        text: "before\n```ts\nnested\n```\nafter",
        filePath: "README.md",
        startLine: 12,
        endLine: 28,
        language: "md",
      }),
    ).toBe(
      "> `@README.md` (L12-L28)\n````md\nbefore\n```ts\nnested\n```\nafter\n````\n",
    );
    expect(formatQuoteSnippetBlock({ text: "   " })).toBe("");
  });

  it("appends quotes without overwriting the current draft", () => {
    const result = appendQuoteSnippet("Existing draft", {
      text: "selected text",
      filePath: "notes.md",
      startLine: 2,
      endLine: 3,
    });
    expect(result.inserted).toBe(true);
    expect(result.nextText).toBe(
      "Existing draft\n\n> `@notes.md` (L2-L3)\n```\nselected text\n```\n",
    );
  });

  it("appends and deduplicates skill slash tokens without clobbering text", () => {
    expect(appendSkillSlash("Draft", "/Review-Code")).toBe(
      "Draft /review-code ",
    );
    expect(appendSkillSlash("Draft /review-code ", "review-code")).toBe(
      "Draft /review-code ",
    );
    expect(appendSkillSlash("Draft", "  ")).toBe("Draft");
  });
});
