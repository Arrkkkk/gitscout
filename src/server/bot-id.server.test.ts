import { checkBotId } from "botid/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { requestIsBot } from "@/server/bot-id.server"

vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () =>
    new Request("https://gitscout.io/_serverFn/x", { headers: { "x-is-human": "token" } })
}))
vi.mock("botid/server", () => ({ checkBotId: vi.fn() }))

describe("requestIsBot", () => {
  beforeEach(() => vi.clearAllMocks())

  it("runs only the free check with the request's headers", async () => {
    vi.mocked(checkBotId).mockResolvedValueOnce({ isBot: true } as Awaited<
      ReturnType<typeof checkBotId>
    >)

    await expect(requestIsBot()).resolves.toBe(true)
    expect(checkBotId).toHaveBeenCalledWith({
      advancedOptions: { checkLevel: "basic", headers: { "x-is-human": "token" } }
    })
  })

  it("reports a failed check and lets the request through", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    vi.mocked(checkBotId).mockRejectedValueOnce(new Error("network"))

    await expect(requestIsBot()).resolves.toBe(false)
    expect(error).toHaveBeenCalledOnce()
    error.mockRestore()
  })
})
