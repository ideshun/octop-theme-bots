import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PackageSkillCard } from "./PackageSkillCard";

const skill = {
  slug: "demo-skill",
  name: "Demo Skill",
  description: "demo",
  path: "/demo-skill",
  kind: "package" as const,
  package_id: "pkg-1",
};

describe("PackageSkillCard delete confirm", () => {
  it("opens the confirm popover when the trash button is clicked", () => {
    const onDelete = vi.fn();
    render(
      <PackageSkillCard
        skill={skill}
        canMutate
        onClick={() => {}}
        onDelete={onDelete}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "common.delete" }));

    // Popconfirm must render an alertdialog with the confirm copy.
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
  });
});
