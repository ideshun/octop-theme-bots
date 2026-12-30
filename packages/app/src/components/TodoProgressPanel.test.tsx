import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { TodoListItem } from "../utils/parseWriteTodos";
import { TodoListView } from "./TodoProgressPanel";

const sampleItems: TodoListItem[] = [
  { id: "1", content: "收集需求", status: "completed" },
  { id: "2", content: "编写测试用例", status: "in_progress" },
  { id: "3", content: "发布版本", status: "pending" },
  { id: "4", content: "废弃步骤", status: "cancelled" },
];

function list(container: HTMLElement): HTMLElement {
  return container.querySelector("ul") as HTMLElement;
}

describe("TodoListView", () => {
  it("列表为空时不渲染内容", () => {
    const { container } = render(<TodoListView items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("显示标题、完成计数、全部步骤及进行中动画", () => {
    const { container } = render(
      <TodoListView items={sampleItems} isStreaming />,
    );

    expect(screen.getByText("Task progress")).toBeInTheDocument();
    expect(screen.getByText("1/4 done")).toBeInTheDocument();
    const steps = list(container).querySelectorAll("li");
    expect(steps).toHaveLength(4);
    expect(screen.getByText("收集需求")).toBeInTheDocument();
    expect(screen.getByText("废弃步骤")).toBeInTheDocument();
    expect(screen.getByText("completed")).toBeInTheDocument();
    expect(screen.getByText("cancelled")).toBeInTheDocument();
    expect(steps[1].querySelector(".animate-spin")).toBeInTheDocument();
    expect(steps[1].querySelector(".line-through")).toBeNull();
    expect(steps[0].querySelector(".line-through")).toBeInTheDocument();
  });

  it("非流式状态下进行中步骤不再旋转，且仍显示当前状态", () => {
    const { container } = render(<TodoListView items={sampleItems} />);

    expect(screen.getByText("1/4 done")).toBeInTheDocument();
    expect(container.querySelectorAll("li")).toHaveLength(4);
    expect(container.querySelector(".animate-spin")).toBeNull();
    expect(screen.getByText("in_progress")).toBeInTheDocument();
  });

  it("全部完成或取消时默认收起，点标题可展开", () => {
    const done: TodoListItem[] = [
      { id: "1", content: "收集需求", status: "completed" },
      { id: "2", content: "废弃步骤", status: "cancelled" },
    ];
    const { container } = render(<TodoListView items={done} />);

    expect(screen.getByText("1/2 done")).toBeInTheDocument();
    expect(container.querySelectorAll("li")).toHaveLength(0);
    const toggle = screen.getByRole("button", { name: /expand/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggle);
    expect(container.querySelectorAll("li")).toHaveLength(2);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(container.querySelector(".animate-spin")).toBeNull();
    expect(screen.queryByText("in_progress")).not.toBeInTheDocument();
  });

  it("点击标题可收起/展开任务列表", () => {
    const { container } = render(<TodoListView items={sampleItems} />);
    expect(container.querySelectorAll("li")).toHaveLength(4);

    const toggle = screen.getByRole("button", { name: /collapse/i });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(toggle);

    expect(container.querySelectorAll("li")).toHaveLength(0);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("1/4 done")).toBeInTheDocument();

    fireEvent.click(toggle);
    expect(container.querySelectorAll("li")).toHaveLength(4);
  });

  it("全部完成后重新出现进行中步骤时自动展开", () => {
    const done: TodoListItem[] = [
      { id: "1", content: "收集需求", status: "completed" },
    ];
    const { container, rerender } = render(<TodoListView items={done} />);
    expect(container.querySelectorAll("li")).toHaveLength(0);

    rerender(
      <TodoListView
        items={[...done, { id: "2", content: "新任务", status: "pending" }]}
      />,
    );
    expect(container.querySelectorAll("li")).toHaveLength(2);
  });
});
