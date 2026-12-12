import { afterEach, describe, expect, it, vi } from "vitest"

import { isWebKit } from "@/helpers/is-webkit"

const AGENTS = {
  safariMac:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
  safariIphone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  chromeIphone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.0.0 Mobile/15E148 Safari/604.1",
  chromeMac:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  chromeAndroid:
    "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  firefoxMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14.0; rv:133.0) Gecko/20100101 Firefox/133.0"
}

describe("isWebKit", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const withAgent = (userAgent: string) => vi.stubGlobal("navigator", { ...navigator, userAgent })

  it("matches Safari and every iOS browser", () => {
    for (const agent of [AGENTS.safariMac, AGENTS.safariIphone, AGENTS.chromeIphone]) {
      withAgent(agent)
      expect(isWebKit()).toBe(true)
    }
  })

  it("leaves out Chrome on desktop and Android, and Firefox", () => {
    for (const agent of [AGENTS.chromeMac, AGENTS.chromeAndroid, AGENTS.firefoxMac]) {
      withAgent(agent)
      expect(isWebKit()).toBe(false)
    }
  })
})
