import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { toastManager } from "@octop/ui";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Drawer } from "./drawer";
import { Modal } from "./modal";
import { DatePicker } from "./controls";
import { Select } from "./select";
import { TreeSelect } from "./tree";
import { message } from "./toast";

afterEach(() => {
  vi.restoreAllMocks();
  message.destroy();
});

describe("Modal / Drawer regressions", () => {
  it("catches onOk rejections and keeps default button handlers", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const onOk = vi.fn().mockRejectedValue(new Error("save failed"));
    const onCancel = vi.fn();
    const okButtonClick = vi.fn();
    render(
      <Modal
        open
        title="Edit"
        onOk={onOk}
        onCancel={onCancel}
        okButtonProps={{ onClick: okButtonClick }}
      >
        body
      </Modal>,
    );

    fireEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(okButtonClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(onOk).toHaveBeenCalledTimes(1));
    expect(console.error).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("keeps Modal.confirm dialog inline maxWidth a valid CSS value", () => {
    act(() => {
      Modal.confirm({ title: "Delete?", content: "Are you sure?" });
    });

    const dialog = screen.getByRole("dialog");
    const maxWidth = dialog.style.maxWidth;
    expect(maxWidth).toBe("min(416px, calc(100vw - 24px))");
    // CSS calc() requires whitespace around + / -. Without it browsers drop
    // the whole maxWidth declaration and w-full stretches the dialog to 100vw.
    expect(maxWidth).not.toMatch(/[a-zA-Z0-9%)}][+-][0-9.(]/);
    expect(dialog.getAttribute("style")).toContain(
      "max-width: min(416px, calc(100vw - 24px))",
    );

    act(() => {
      Modal.destroyAll();
    });
  });

  it("honors destroyOnHidden and destroyOnClose", () => {
    const { rerender } = render(
      <Modal open destroyOnHidden>
        <div>secret modal body</div>
      </Modal>,
    );
    expect(screen.getByText("secret modal body")).toBeInTheDocument();
    rerender(
      <Modal open={false} destroyOnHidden>
        <div>secret modal body</div>
      </Modal>,
    );
    expect(screen.queryByText("secret modal body")).toBeNull();

    rerender(
      <Drawer open destroyOnClose>
        <div>secret drawer body</div>
      </Drawer>,
    );
    expect(screen.getByText("secret drawer body")).toBeInTheDocument();
    rerender(
      <Drawer open={false} destroyOnClose>
        <div>secret drawer body</div>
      </Drawer>,
    );
    expect(screen.queryByText("secret drawer body")).toBeNull();
  });
});

describe("Portal panel bubbling", () => {
  it("stops clicks inside Select / DatePicker / TreeSelect panels", () => {
    const onOuterClick = vi.fn();
    render(
      <div onClick={onOuterClick}>
        <Select placeholder="Pick" options={[{ value: "a", label: "Alpha" }]} />
        <DatePicker />
        <TreeSelect treeData={[{ value: "node", title: "Node" }]} />
      </div>,
    );

    fireEvent.click(screen.getByText("Pick"));
    onOuterClick.mockClear();
    fireEvent.click(screen.getByRole("option", { name: "Alpha" }));
    expect(onOuterClick).not.toHaveBeenCalled();
  });
});

describe("message duration", () => {
  it("forwards the duration argument when config omits it", () => {
    const added: Array<{ timeout?: number }> = [];
    const spy = vi.spyOn(toastManager, "add").mockImplementation((data) => {
      added.push(data);
      return "mock-id";
    });
    act(() => {
      message.success({ content: "saved" }, 7);
    });
    expect(spy).toHaveBeenCalled();
    expect(added[0]?.timeout).toBe(7000);
  });
});
