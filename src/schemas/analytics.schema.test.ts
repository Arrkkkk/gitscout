import { readdirSync, readFileSync } from "node:fs"

import { describe, expect, it } from "vitest"

import { analyticsEventSchema, pagePathSchema } from "@/schemas/analytics.schema"

describe("pagePathSchema", () => {
  it("accepts every page of the site, with or without a language", () => {
    const pages = [
      "/",
      "/tr",
      "/leaderboard",
      "/special-cards",
      "/hall-of-fame",
      "/tr/hall-of-fame",
      "/github-stars",
      "/tr/github-stars",
      "/recap",
      "/history",
      "/tr/risers",
      "/thanks",
      "/tr/recap",
      "/tr/login",
      "/settings",
      "/top",
      "/tr/top/[page]",
      "/league",
      "/league/[code]",
      "/u/shadcn",
      "/u/shadcn/recap",
      "/tr/u/shadcn/recap/",
      "/vs/shadcn/torvalds"
    ]
    for (const page of pages) expect(pagePathSchema.safeParse(page).success).toBe(true)
  })

  it("rejects real league codes, top segments and unknown paths", () => {
    for (const path of [
      "/league/a1B2c3",
      "/top/anything",
      "/admin",
      "/login/x",
      "/llms.txt",
      // Only a redirect now; it never renders a page to count.
      "/season",
      "/u/shadcn/season",
      "/u/shadcn/recap/x"
    ]) {
      expect(pagePathSchema.safeParse(path).success).toBe(false)
    }
  })
})

describe("analyticsEventSchema", () => {
  it("accepts the events the site sends", () => {
    expect(
      analyticsEventSchema.safeParse({ name: "card_shared", login: "shadcn", target: "x" }).success
    ).toBe(true)
    expect(
      analyticsEventSchema.safeParse({ name: "card_request_failed", reason: "github:not-found" })
        .success
    ).toBe(true)
  })

  it("accepts a card request only with a known place and whether it was new", () => {
    const event = { name: "card_requested", login: "shadcn", from: "home", new: true }
    expect(analyticsEventSchema.safeParse(event).success).toBe(true)
    expect(
      analyticsEventSchema.safeParse({ ...event, from: "duel_swap", new: false }).success
    ).toBe(true)
    expect(analyticsEventSchema.safeParse({ ...event, from: "elsewhere" }).success).toBe(false)
    expect(
      analyticsEventSchema.safeParse({ name: "card_requested", login: "shadcn" }).success
    ).toBe(false)
  })

  it("accepts a sign-in only from a known place", () => {
    const event = { name: "sign_in_started", placement: "login" }
    expect(analyticsEventSchema.safeParse(event).success).toBe(true)
    expect(analyticsEventSchema.safeParse({ ...event, placement: "elsewhere" }).success).toBe(false)
  })

  it("rejects free text in logins, reasons and share targets", () => {
    expect(
      analyticsEventSchema.safeParse({ name: "card_downloaded", login: "not a login!" }).success
    ).toBe(false)
    expect(
      analyticsEventSchema.safeParse({ name: "card_request_failed", reason: "anything goes" })
        .success
    ).toBe(false)
    expect(
      analyticsEventSchema.safeParse({ name: "card_shared", login: "shadcn", target: "spam" })
        .success
    ).toBe(false)
  })
})

describe("removed values", () => {
  it("rejects share targets and placements the site no longer has", () => {
    for (const event of [
      { name: "card_shared", login: "shadcn", target: "image" },
      { name: "card_shared", login: "shadcn", target: "copy_x" },
      { name: "card_shared", login: "shadcn", target: "native" },
      { name: "github_star_clicked", placement: "card" },
      { name: "sign_in_started", placement: "season" }
    ]) {
      expect(analyticsEventSchema.safeParse(event).success).toBe(false)
    }
  })
})

describe("invite and challenge events", () => {
  it("accepts an invite without saying which page and a challenge with its sender", () => {
    for (const event of [
      { name: "invite_shared", kind: "top", via: "native" },
      { name: "invite_shared", kind: "league", via: "copy_link" },
      { name: "challenge_opened", login: "shadcn" }
    ]) {
      expect(analyticsEventSchema.safeParse(event).success).toBe(true)
    }
    expect(
      analyticsEventSchema.safeParse({ name: "invite_shared", kind: "profile", via: "native" })
        .success
    ).toBe(false)
    expect(
      analyticsEventSchema.safeParse({ name: "challenge_opened", login: "not a login!" }).success
    ).toBe(false)
  })
})

describe("recap events", () => {
  const base = { login: "shadcn", year: 2026 }

  it("accepts the recap events with a login and a year", () => {
    for (const event of [
      { name: "recap_story_opened", ...base, from: "landing" },
      { name: "recap_story_opened", ...base, from: "profile" },
      { name: "recap_story_opened", ...base, from: "link" },
      { name: "recap_story_opened", ...base, from: "header" },
      { name: "recap_story_opened", ...base, from: "hero" },
      { name: "recap_finale_reached", ...base },
      { name: "recap_story_left", ...base, screen: "languages" },
      { name: "recap_story_left", ...base, screen: "support" },
      { name: "recap_image_downloaded", ...base, image: "place" },
      { name: "recap_image_downloaded", ...base, image: "languages" },
      { name: "recap_shared", ...base, target: "whatsapp" }
    ]) {
      expect(analyticsEventSchema.safeParse(event).success).toBe(true)
    }
  })

  it("rejects free text, odd years and unknown screens", () => {
    for (const event of [
      { name: "recap_finale_reached", login: "not a login!", year: 2026 },
      { name: "recap_finale_reached", login: "shadcn", year: 1999 },
      { name: "recap_finale_reached", login: "shadcn", year: 2025 },
      { name: "recap_finale_reached", login: "shadcn" },
      { name: "recap_image_downloaded", ...base, image: "anything" },
      { name: "recap_shared", ...base, target: "copy_linkedin" },
      { name: "recap_shared", ...base, target: "copy" },
      { name: "recap_story_opened", ...base },
      { name: "recap_story_opened", ...base, from: "button" },
      { name: "recap_story_left", ...base },
      { name: "recap_story_left", ...base, screen: "anything" },
      { name: "recap_video_downloaded", ...base }
    ]) {
      expect(analyticsEventSchema.safeParse(event).success).toBe(false)
    }
  })
})

describe("engagement events", () => {
  it("accepts each with its closed list of values", () => {
    for (const event of [
      { name: "duel_started", left: "shadcn", right: "torvalds", via: "random" },
      { name: "duel_started", left: "shadcn", right: "torvalds", via: "swap" },
      { name: "league_action", action: "joined" },
      { name: "profile_updated", field: "birth_date", from: "setup" },
      { name: "profile_setup", step: "team", action: "skipped" },
      { name: "special_card_saved", login: "shadcn", occasion: "galatasaray", via: "copy" },
      { name: "recap_embed_copied", login: "shadcn", year: 2026, format: "markdown" },
      { name: "player_link_clicked", login: "shadcn", link: "repo", placement: "profile" },
      { name: "outbound_clicked", target: "sponsor", placement: "footer" },
      { name: "cta_clicked", placement: "profile_get_card" },
      { name: "feature_used", feature: "leaderboard_sort" },
      { name: "github_star_clicked", placement: "footer" },
      { name: "github_star_clicked", placement: "recap_story" },
      { name: "outbound_clicked", target: "sponsor", placement: "recap_story" },
      { name: "card_requested", login: "shadcn", from: "profile", new: true }
    ]) {
      expect(analyticsEventSchema.safeParse(event).success).toBe(true)
    }
  })

  it("rejects free text where a closed list is expected", () => {
    for (const event of [
      { name: "feature_used", feature: "anything" },
      { name: "special_card_saved", login: "shadcn", occasion: "Not A Slug!", via: "copy" },
      { name: "outbound_clicked", target: "https://example.com", placement: "footer" },
      { name: "duel_started", left: "not a login!", right: "torvalds", via: "search" }
    ]) {
      expect(analyticsEventSchema.safeParse(event).success).toBe(false)
    }
  })

  it("never sends a league's code", () => {
    const parsed = analyticsEventSchema.parse({
      name: "league_action",
      action: "joined",
      code: "a1B2c3"
    })
    expect(parsed).not.toHaveProperty("code")
  })
})

/** The event names the newest migration that redefines `record_event` lets through. */
function allowedEventNames(): string[] {
  const migrations = "supabase/migrations"
  const sql = readdirSync(migrations)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .reverse()
    .map((name) => readFileSync(`${migrations}/${name}`, "utf8"))
    .find((text) => text.includes("function gitscout.record_event("))
  const list = sql?.match(/p_name not in \(([^)]*)\)/)?.[1] ?? ""
  return [...list.matchAll(/'([a-z_]+)'/g)].flatMap((match) => (match[1] ? [match[1]] : []))
}

describe("the database's event list", () => {
  // The database rejects a name it doesn't know, so a new event has to ship with its migration.
  it("lets through every event the site sends", () => {
    const allowed = new Set(allowedEventNames())
    const sent = analyticsEventSchema.options.map((option) => option.shape.name.value)
    expect(allowed.size).toBeGreaterThan(0)
    expect(sent.filter((name) => !allowed.has(name))).toEqual([])
  })
})
