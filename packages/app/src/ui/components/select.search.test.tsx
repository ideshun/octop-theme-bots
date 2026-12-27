import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Select } from "./select";

const OPTIONS = [
  { value: "alpha", label: "Alpha Model" },
  { value: "beta", label: "Beta Model" },
  { value: "gamma", label: "Gamma Video" },
];

describe("Select showSearch behavior", () => {
  it("hides the selected label while searching and uses it as input placeholder", async () => {
    const user = userEvent.setup();
    render(
      <Select
        showSearch
        value="alpha"
        aria-label="Model"
        placeholder="Select model"
        options={OPTIONS}
      />,
    );

    const combobox = screen.getByRole("combobox", { name: "Model" });
    await user.click(combobox);

    expect(combobox).toHaveAttribute("aria-expanded", "true");
    expect(combobox).toHaveAttribute("placeholder", "Alpha Model");
    const trigger = combobox.closest('[data-slot="select-trigger"]');
    expect(trigger).not.toBeNull();
    const displayLabel = within(trigger as HTMLElement).getByText(
      "Alpha Model",
      { selector: "span" },
    );
    expect(displayLabel.className).toContain("hidden");

    // Clicking inside the search input while open should keep the dropdown open.
    await user.click(combobox);
    expect(combobox).toHaveAttribute("aria-expanded", "true");
  });

  it("uses the select placeholder when searching without a selected value", async () => {
    const user = userEvent.setup();
    render(
      <Select
        showSearch
        aria-label="Model"
        placeholder="Select model"
        options={OPTIONS}
      />,
    );

    const combobox = screen.getByRole("combobox", { name: "Model" });
    await user.click(combobox);

    expect(combobox).toHaveAttribute("placeholder", "Select model");
    const displayPlaceholder = screen.getByText("Select model", {
      selector: "span",
    });
    expect(displayPlaceholder.className).toContain("hidden");
  });

  it("filters out unmatched selected options during search", async () => {
    const user = userEvent.setup();
    render(
      <Select
        showSearch
        value="alpha"
        aria-label="Model"
        placeholder="Select model"
        options={OPTIONS}
      />,
    );

    const combobox = screen.getByRole("combobox", { name: "Model" });
    await user.click(combobox);
    await user.type(combobox, "gamma");

    expect(
      screen.getByRole("option", { name: "Gamma Video" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Alpha Model" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Beta Model" }),
    ).not.toBeInTheDocument();
  });

  it("shows empty state when search matches no options even if a value is selected", async () => {
    const user = userEvent.setup();
    render(
      <Select
        showSearch
        value="alpha"
        aria-label="Model"
        notFoundContent="No matching model"
        options={OPTIONS}
      />,
    );

    const combobox = screen.getByRole("combobox", { name: "Model" });
    await user.click(combobox);
    await user.type(combobox, "zzz-not-found");

    expect(screen.getByText("No matching model")).toBeInTheDocument();
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });
});
