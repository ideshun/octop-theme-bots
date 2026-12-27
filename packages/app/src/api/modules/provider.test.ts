import { beforeEach, describe, expect, it, vi } from "vitest";

const { requestMock } = vi.hoisted(() => ({
  requestMock: vi.fn(),
}));

vi.mock("../request", () => ({
  request: requestMock,
  bridgeAgentHeaders: (agentId?: string | null) =>
    agentId ? { "X-Octop-Agent-Id": agentId } : undefined,
}));

import { providerApi } from "./provider";

describe("providerApi.listResolvedModels", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the model list when the API returns an array", async () => {
    const models = [{ provider_name: "openai", model: "gpt-5" }];
    requestMock.mockResolvedValue(models);

    await expect(providerApi.listResolvedModels("agent-1")).resolves.toEqual(
      models,
    );
    expect(requestMock).toHaveBeenCalledWith("/providers/resolved", {
      headers: { "X-Octop-Agent-Id": "agent-1" },
    });
  });

  it.each([null, {}, "<html>error</html>", 42])(
    "rejects non-array payloads (%j) so callers treat the catalog as unavailable",
    async (payload) => {
      requestMock.mockResolvedValue(payload);

      await expect(providerApi.listResolvedModels()).rejects.toThrow(
        "Invalid resolved models response",
      );
    },
  );
});
