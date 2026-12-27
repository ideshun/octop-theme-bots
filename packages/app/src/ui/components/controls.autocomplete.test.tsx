import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AutoComplete } from "./controls";
import { Input } from "./input";

describe("AutoComplete", () => {
  it("clones a custom Input child without leaking children onto a void <input>", () => {
    const handleChange = vi.fn();
    const handleSelect = vi.fn();
    const childFocus = vi.fn();

    render(
      <AutoComplete
        value=""
        options={[
          { value: "typesafe/jev-1.13", label: "typesafe/jev-1.13" },
          { value: "~typesafe/jev-latest", label: "~typesafe/jev-latest" },
        ]}
        onChange={handleChange}
        onSelect={handleSelect}
      >
        <Input
          spellCheck={false}
          placeholder="typesafe/jev-1.13"
          data-testid="custom-ac-input"
          onFocus={childFocus}
        />
      </AutoComplete>,
    );

    const input = screen.getByTestId("custom-ac-input") as HTMLInputElement;
    expect(input.tagName).toBe("INPUT");
    expect(input).toHaveAttribute("placeholder", "typesafe/jev-1.13");
    expect(input).toHaveAttribute("spellcheck", "false");

    fireEvent.focus(input);
    expect(childFocus).toHaveBeenCalledTimes(1);
    expect(screen.getByText("typesafe/jev-1.13")).toBeInTheDocument();

    fireEvent.click(screen.getByText("~typesafe/jev-latest"));
    expect(handleChange).toHaveBeenCalledWith("~typesafe/jev-latest");
    expect(handleSelect).toHaveBeenCalledWith(
      "~typesafe/jev-latest",
      expect.objectContaining({ value: "~typesafe/jev-latest" }),
    );
  });

  it("renders a standalone input, strips non-DOM props, and reflects validation state", () => {
    const onOpenChange = vi.fn();
    render(
      <AutoComplete
        options={[{ value: "ap-guangzhou", label: "Guangzhou" }]}
        placeholder="ap-guangzhou"
        status="error"
        aria-invalid={true}
        onOpenChange={onOpenChange}
        notFoundContent="No region"
      />,
    );

    const input = screen.getByPlaceholderText("ap-guangzhou");
    expect(input.className).toContain("border-destructive");
    expect(input).not.toHaveAttribute("notFoundContent");

    fireEvent.focus(input);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByText("Guangzhou")).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByText("Guangzhou")).not.toBeInTheDocument();
  });
});
