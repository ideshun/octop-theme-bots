import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, saveMock, testMock, layaStatusMock, msgSuccess, msgError } =
  vi.hoisted(() => ({
    getMock: vi.fn(),
    saveMock: vi.fn(),
    testMock: vi.fn(),
    layaStatusMock: vi.fn(),
    msgSuccess: vi.fn(),
    msgError: vi.fn(),
  }));

vi.mock("../../../../api/modules/decision", () => ({
  decisionApi: {
    get: getMock,
    save: saveMock,
    test: testMock,
    layaStatus: layaStatusMock,
    installLaya: vi.fn(),
    startLaya: vi.fn(),
    stopLaya: vi.fn(),
  },
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "zh" },
  }),
}));

vi.mock("@/ui", async () => {
  const actual = await vi.importActual<typeof import("@/ui")>("@/ui");
  return {
    ...actual,
    App: {
      ...actual.App,
      useApp: () => ({
        message: {
          success: msgSuccess,
          error: msgError,
          info: vi.fn(),
          warning: vi.fn(),
        },
        modal: { confirm: vi.fn() },
      }),
    },
  };
});

import { DecisionSettingsPanel } from "./DecisionSettingsPanel";

describe("DecisionSettingsPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    layaStatusMock.mockResolvedValue({ running: false });
  });

  it("opens the custom decision drawer without crashing on AutoComplete child Input", async () => {
    getMock.mockResolvedValue({
      enabled: true,
      provider: "custom",
      endpoint: "https://example.com/decision",
      model: "my-decision-model",
      skills: true,
      tools: false,
      team: true,
      threshold: 0.6,
      tool_min_count: 8,
      api_key_set: false,
      active: true,
      services: [
        {
          provider: "custom",
          endpoint: "https://example.com/decision",
          model: "my-decision-model",
          api_key_set: false,
        },
      ],
    });

    render(<DecisionSettingsPanel />);

    const editTrigger = await screen.findByText("models.decisionClickToEdit");
    fireEvent.click(editTrigger);

    expect(
      await screen.findByDisplayValue("https://example.com/decision"),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("my-decision-model")).toBeInTheDocument();
  });

  it("normalizes malformed settings payloads and does not misreport save success", async () => {
    getMock.mockResolvedValue({
      enabled: true,
      provider: "unknown-provider",
      endpoint: null,
      model: 123,
      services: [
        null,
        { provider: "bogus", endpoint: "https://bad.example" },
        {
          provider: "jev",
          endpoint: "https://openrouter.ai/api/alpha/decisions",
          model: "typesafe/jev-1.13",
          api_key_set: true,
        },
      ],
      threshold: "not-a-number",
    });
    saveMock.mockResolvedValue("ok");

    render(<DecisionSettingsPanel />);

    const saveBtn = await screen.findByRole("button", { name: "common.save" });
    await waitFor(() => expect(saveBtn).toBeEnabled());

    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(saveMock).toHaveBeenCalledTimes(1);
      expect(msgSuccess).toHaveBeenCalledWith("models.decisionSaved");
    });
    expect(msgError).not.toHaveBeenCalled();
  });
});
