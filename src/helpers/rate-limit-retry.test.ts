import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { withRateLimitRetry } from "@/helpers/rate-limit-retry"

describe("withRateLimitRetry", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("returns the first result without waiting", async () => {
    const save = vi.fn().mockResolvedValue("saved")
    await expect(withRateLimitRetry(save)).resolves.toBe("saved")
    expect(save).toHaveBeenCalledTimes(1)
  })

  it("waits out the rate limit and saves once more", async () => {
    const save = vi
      .fn()
      .mockRejectedValueOnce(new Error("account:rate-limit"))
      .mockResolvedValueOnce("saved")
    const result = withRateLimitRetry(save)

    await vi.advanceTimersByTimeAsync(3199)
    expect(save).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(1)
    await expect(result).resolves.toBe("saved")
    expect(save).toHaveBeenCalledTimes(2)
  })

  it("passes on a second rate limit instead of retrying again", async () => {
    const save = vi.fn().mockRejectedValue(new Error("account:rate-limit"))
    const result = withRateLimitRetry(save)
    const assertion = expect(result).rejects.toThrow("account:rate-limit")

    await vi.advanceTimersByTimeAsync(3200)
    await assertion
    expect(save).toHaveBeenCalledTimes(2)
  })

  it("rethrows other errors at once", async () => {
    const save = vi.fn().mockRejectedValue(new Error("account:invalid"))
    await expect(withRateLimitRetry(save)).rejects.toThrow("account:invalid")
    expect(save).toHaveBeenCalledTimes(1)
  })

  it("rethrows values that are not errors", async () => {
    const save = vi.fn().mockRejectedValue("account:rate-limit")
    await expect(withRateLimitRetry(save)).rejects.toBe("account:rate-limit")
    expect(save).toHaveBeenCalledTimes(1)
  })
})
