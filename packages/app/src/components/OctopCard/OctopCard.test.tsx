import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OctopCard, OctopCardState } from "./OctopCard";

describe("OctopCard", () => {
  it("adds button semantics and activates on Enter and Space when clickable", () => {
    const onClick = vi.fn();
    const onInnerClick = vi.fn();
    render(
      <OctopCard clickable onClick={onClick}>
        <span>Card body</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInnerClick();
          }}
        >
          Inner
        </button>
      </OctopCard>,
    );

    const card = screen.getByRole("button", { name: /Card body/ });
    expect(card).toHaveAttribute("tabindex", "0");

    fireEvent.click(card);
    expect(onClick).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(card, { key: "Enter" });
    // Space must preventDefault to avoid scrolling the page.
    expect(fireEvent.keyDown(card, { key: " " })).toBe(false);
    expect(onClick).toHaveBeenCalledTimes(3);

    // Keyboard events bubbling from a nested button must not activate the card.
    const inner = screen.getByRole("button", { name: "Inner" });
    fireEvent.keyDown(inner, { key: "Enter" });
    fireEvent.keyDown(inner, { key: " " });
    // Clicking an inner button that stops propagation must not trigger the card.
    fireEvent.click(inner);
    expect(onInnerClick).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it("respects caller role, tabIndex and onKeyDown without duplicate activation", () => {
    const onClick = vi.fn();
    const onKeyDown = vi.fn((event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
      }
    });
    render(
      <OctopCard
        clickable
        role="link"
        tabIndex={-1}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        <span>Custom card</span>
      </OctopCard>,
    );

    const card = screen.getByRole("link", { name: /Custom card/ });
    expect(card).toHaveAttribute("tabindex", "-1");
    fireEvent.keyDown(card, { key: "Enter" });
    fireEvent.keyDown(card, { key: " " });
    expect(onKeyDown).toHaveBeenCalledTimes(2);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("still activates on Enter and Space when caller onKeyDown handles other keys", () => {
    const onClick = vi.fn();
    const onEscape = vi.fn();
    render(
      <OctopCard
        clickable
        onClick={onClick}
        onKeyDown={(event) => {
          if (event.key === "Escape") onEscape();
        }}
      >
        <span>Other keys</span>
      </OctopCard>,
    );

    const card = screen.getByRole("button", { name: /Other keys/ });
    fireEvent.keyDown(card, { key: "Escape" });
    expect(onEscape).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();

    fireEvent.keyDown(card, { key: "Enter" });
    fireEvent.keyDown(card, { key: " " });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("omits button semantics when not clickable", () => {
    render(<OctopCard>Static card</OctopCard>);
    const card = screen.getByText("Static card");
    expect(card).not.toHaveAttribute("role");
    expect(card).not.toHaveAttribute("tabindex");
  });

  it("applies semantic tone classes on OctopCardState", () => {
    const { rerender } = render(
      <OctopCardState tone="success">Connected</OctopCardState>,
    );
    expect(screen.getByText("Connected").className).toMatch(/bg-success\/15/);

    rerender(<OctopCardState tone="danger">Disconnected</OctopCardState>);
    expect(screen.getByText("Disconnected").className).toMatch(
      /bg-destructive\/15/,
    );

    rerender(<OctopCardState tone="info">Configured</OctopCardState>);
    expect(screen.getByText("Configured").className).toMatch(/bg-info\/15/);
  });
});
