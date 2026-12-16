import { describe, expect, it } from "vitest"

import { referrerChannel } from "@/helpers/referrer-channel"

describe("referrerChannel", () => {
  it("names known sites and their subdomains", () => {
    expect(referrerChannel("https://t.co/abc", "gitscout.io")).toBe("x")
    expect(referrerChannel("https://www.linkedin.com/feed/", "gitscout.io")).toBe("linkedin")
    expect(referrerChannel("https://old.reddit.com/r/github", "gitscout.io")).toBe("reddit")
    expect(referrerChannel("https://dev.to/someone/post", "gitscout.io")).toBe("devto")
    expect(referrerChannel("https://www.google.com.tr/", "gitscout.io")).toBe("google")
    expect(referrerChannel("https://www.google.fr/", "gitscout.io")).toBe("google")
    expect(referrerChannel("https://l.facebook.com/", "gitscout.io")).toBe("facebook")
  })

  it("reads Android app referrers", () => {
    expect(referrerChannel("android-app://com.linkedin.android/", "gitscout.io")).toBe("linkedin")
    expect(referrerChannel("android-app://com.whatsapp/", "gitscout.io")).toBe("whatsapp")
  })

  it("skips empty referrers and the site itself", () => {
    expect(referrerChannel("", "gitscout.io")).toBeNull()
    expect(referrerChannel("https://gitscout.io/leaderboard", "gitscout.io")).toBeNull()
    expect(referrerChannel("https://www.gitscout.io/", "gitscout.io")).toBeNull()
    expect(referrerChannel("https://gitscout.io/", "www.gitscout.io")).toBeNull()
  })

  it("puts unknown sites under other", () => {
    expect(referrerChannel("https://example.com/", "gitscout.io")).toBe("other")
    expect(referrerChannel("https://notdev.to/", "gitscout.io")).toBe("other")
    expect(referrerChannel("not a url", "gitscout.io")).toBe("other")
  })
})
