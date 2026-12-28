import { describe, expect, it } from "vitest";
import { loadMermaid } from "./mermaidLoader";

// jsdom has no SVG text metrics; mermaid's htmlLabels:false path measures
// <text> nodes with getComputedTextLength / getBBox.
if (typeof SVGElement !== "undefined") {
  SVGElement.prototype.getComputedTextLength = function () {
    return (this.textContent?.length ?? 1) * 8;
  };
  SVGElement.prototype.getBBox = function () {
    return {
      x: 0,
      y: 0,
      width: (this.textContent?.length ?? 1) * 8,
      height: 16,
    } as DOMRect;
  };
}

describe("loadMermaid security config", () => {
  it("renders common diagrams in strict mode and strips HTML injection", async () => {
    const mermaid = await loadMermaid();

    const flowchart = await mermaid.render(
      "test-flowchart",
      "flowchart LR\n  A[Start] --> B{OK?}\n  B -->|yes| C[Done]",
    );
    expect(flowchart.svg).toContain("<svg");
    expect(flowchart.svg).toContain("Start");
    expect(flowchart.svg).toContain("Done");

    const sequence = await mermaid.render(
      "test-sequence",
      "sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi",
    );
    expect(sequence.svg).toContain("<svg");
    expect(sequence.svg).toContain("Alice");

    const malicious = await mermaid.render(
      "test-xss",
      'flowchart LR\n  A["<img src=x onerror=alert(1)>"] --> B[ok]',
    );
    expect(malicious.svg).not.toContain("onerror");
    expect(malicious.svg).not.toContain("<img");
  });
});
