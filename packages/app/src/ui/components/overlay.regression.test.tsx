import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Dropdown, Popconfirm, Popover, Tooltip } from "./overlay";

afterEach(() => {
  vi.restoreAllMocks();
});

function openPopconfirm(ui: React.ReactElement) {
  render(ui);
  fireEvent.click(screen.getByRole("button", { name: "delete" }));
  return screen.getByRole("alertdialog");
}

describe("Popconfirm regressions", () => {
  it("does not bubble clicks from the portal panel to an outer handler", () => {
    const onOuterClick = vi.fn();
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    openPopconfirm(
      <div onClick={onOuterClick}>
        <Popconfirm
          title="Delete?"
          description="This cannot be undone"
          onCancel={onCancel}
          onConfirm={onConfirm}
        >
          <button type="button">delete</button>
        </Popconfirm>
      </div>,
    );

    onOuterClick.mockClear();
    fireEvent.click(screen.getByText("Delete?"));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOuterClick).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "delete" }));
    onOuterClick.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(onOuterClick).not.toHaveBeenCalled();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("catches rejected onConfirm and closes the panel", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const onConfirm = vi.fn().mockRejectedValue(new Error("boom"));
    openPopconfirm(
      <Popconfirm title="Delete?" onConfirm={onConfirm}>
        <button type="button">delete</button>
      </Popconfirm>,
    );

    fireEvent.click(screen.getByRole("button", { name: "OK" }));

    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("locks busy before calling onConfirm and prevents duplicate calls", async () => {
    let resolve!: () => void;
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        }),
    );
    openPopconfirm(
      <Popconfirm title="Delete?" onConfirm={onConfirm}>
        <button type="button">delete</button>
      </Popconfirm>,
    );

    const ok = screen.getByRole("button", { name: "OK" });
    fireEvent.click(ok);
    fireEvent.click(ok);
    expect(onConfirm).toHaveBeenCalledTimes(1);

    resolve();
    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
  });

  it("toggles on trigger click and hides when disabled even if open is true", () => {
    const onOpenChange = vi.fn();
    render(
      <Popconfirm title="Delete?" onOpenChange={onOpenChange}>
        <button type="button">delete</button>
      </Popconfirm>,
    );
    fireEvent.click(screen.getByRole("button", { name: "delete" }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "delete" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    render(
      <Popconfirm title="Hidden" open disabled>
        <button type="button">other</button>
      </Popconfirm>,
    );
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("keeps external button onClick handlers and labels the alertdialog", () => {
    const onOkClick = vi.fn();
    const onCancelClick = vi.fn();
    const onConfirm = vi.fn();
    const dialog = openPopconfirm(
      <Popconfirm
        title="Delete?"
        description="Careful"
        okButtonProps={{ onClick: onOkClick }}
        cancelButtonProps={{ onClick: onCancelClick }}
        onConfirm={onConfirm}
      >
        <button type="button">delete</button>
      </Popconfirm>,
    );

    expect(dialog.getAttribute("aria-labelledby")).toBeTruthy();
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    expect(
      document.getElementById(dialog.getAttribute("aria-labelledby")!),
    ).toHaveTextContent("Delete?");
    expect(
      document.getElementById(dialog.getAttribute("aria-describedby")!),
    ).toHaveTextContent("Careful");

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancelClick).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "delete" }));
    fireEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(onOkClick).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe("Dropdown regressions", () => {
  it("opens on click by default and stops menu clicks from bubbling", () => {
    const onOuterClick = vi.fn();
    const onMenuClick = vi.fn();
    render(
      <div onClick={onOuterClick}>
        <Dropdown
          menu={{
            items: [{ key: "edit", label: "编辑" }],
            onClick: onMenuClick,
          }}
        >
          <button type="button">more</button>
        </Dropdown>
      </div>,
    );

    fireEvent.click(screen.getByRole("button", { name: "more" }));
    onOuterClick.mockClear();
    fireEvent.click(screen.getByRole("menuitem", { name: "编辑" }));

    expect(onMenuClick).toHaveBeenCalledTimes(1);
    expect(onOuterClick).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("Tooltip / Popover trigger regressions", () => {
  it("supports focus-only Tooltip and Popover triggers", () => {
    render(
      <>
        <Tooltip title="focus tip" trigger="focus">
          <button type="button">tip-target</button>
        </Tooltip>
        <Popover content="focus popover" trigger="focus">
          <button type="button">popover-target</button>
        </Popover>
      </>,
    );

    fireEvent.focus(screen.getByRole("button", { name: "tip-target" }));
    expect(screen.getByText("focus tip")).toBeInTheDocument();
    fireEvent.blur(screen.getByRole("button", { name: "tip-target" }));
    expect(screen.queryByText("focus tip")).toBeNull();

    fireEvent.focus(screen.getByText("popover-target"));
    expect(screen.getByText("focus popover")).toBeInTheDocument();
    fireEvent.blur(screen.getByText("popover-target"));
    expect(screen.queryByText("focus popover")).toBeNull();
  });
});
