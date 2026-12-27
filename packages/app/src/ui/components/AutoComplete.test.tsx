import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AutoComplete } from "./controls";
import Input from "./input";

/**
 * Regression guard for the settings → models → decision model → custom crash:
 * the legacy antd idiom `<AutoComplete><Input/></AutoComplete>` used to leak
 * the child element into `...rest` and onto the native `<input>`, which React
 * 19 rejects with "input is a void element tag and must neither have children
 * nor use dangerouslySetInnerHTML" (Minified React error #137 in production).
 */
describe("AutoComplete", () => {
  it("does not forward a child element to the native input", () => {
    const errors: string[] = [];
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(" "));
      originalError(...args);
    };
    try {
      render(
        <AutoComplete options={[]} value="" onChange={() => {}}>
          <Input spellCheck={false} placeholder="https://example.test/v1" />
        </AutoComplete>,
      );
    } finally {
      console.error = originalError;
    }

    expect(errors.join("\n")).not.toContain("void element");
    const input = screen.getByPlaceholderText("https://example.test/v1");
    expect(input.tagName).toBe("INPUT");
    expect(input.children.length).toBe(0);
    expect(input.getAttribute("spellcheck")).toBe("false");
  });

  it("renders without children", () => {
    render(
      <AutoComplete
        options={[]}
        value=""
        onChange={() => {}}
        placeholder="ap-guangzhou"
      />,
    );
    expect(screen.getByPlaceholderText("ap-guangzhou")).toBeTruthy();
  });
});
