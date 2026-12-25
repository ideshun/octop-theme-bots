import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Form } from "./form";
import { Input } from "./input";
import { Select } from "./select";

function ValidateFieldsHarness() {
  const [form] = Form.useForm<{ model?: string; name?: string }>();
  return (
    <Form form={form} initialValues={{ model: "m-1", name: "" }}>
      <Form.Item
        name="name"
        label="Name"
        rules={[{ required: true, message: "Name is required" }]}
      >
        <Input />
      </Form.Item>
      <Form.Item
        name="model"
        label="Video Model"
        rules={[{ required: true, message: "Please select a video model" }]}
      >
        <Select
          allowClear
          showSearch
          options={[{ value: "m-1", label: "Model 1" }]}
        />
      </Form.Item>
      <button
        type="button"
        onClick={() => {
          void form.validateFields().catch(() => {});
        }}
      >
        Validate
      </button>
      <button
        type="button"
        onClick={() => {
          form.setFields([{ name: "name", errors: ["Manual error"] }]);
        }}
      >
        SetError
      </button>
      <button
        type="button"
        onClick={() => {
          form.setFields([{ name: "name", errors: [] }]);
        }}
      >
        ClearError
      </button>
    </Form>
  );
}

describe("Form validation visibility", () => {
  it("shows errors triggered by validateFields() even before blur", async () => {
    const user = userEvent.setup();
    render(<ValidateFieldsHarness />);

    await user.click(screen.getByRole("button", { name: "Validate" }));

    expect(await screen.findByText("Name is required")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("shows error and red border immediately when clearing a required Select", async () => {
    const user = userEvent.setup();
    render(<ValidateFieldsHarness />);

    const clearBtn = screen.getByRole("button", { name: "clear" });
    const trigger = clearBtn.closest('[data-slot="select-trigger"]');
    await user.click(clearBtn);

    expect(
      await screen.findByText("Please select a video model"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Video Model" }),
    ).toHaveAttribute("aria-invalid", "true");
    expect(trigger?.className).toContain("border-destructive");
  });

  it("shows manual errors from setFields() and clears them with errors: []", async () => {
    const user = userEvent.setup();
    render(<ValidateFieldsHarness />);

    await user.click(screen.getByRole("button", { name: "SetError" }));
    expect(await screen.findByText("Manual error")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "ClearError" }));
    await waitFor(() => {
      expect(screen.queryByText("Manual error")).not.toBeInTheDocument();
    });
  });
});
