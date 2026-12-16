import { describe, expect, it } from "vitest"

import { groupCompanies } from "@/helpers/company/company-groups"

const members = (groups: ReturnType<typeof groupCompanies<string>>, slug: string) =>
  groups.find((group) => group.slug === slug)?.players

describe("groupCompanies", () => {
  it("puts someone in every company their field links to", () => {
    const groups = groupCompanies([
      { company: "@homeruntech @armutcom @ProntoPro", player: "blind" },
      { company: "@armutcom", player: "colleague" }
    ])
    expect(members(groups, "homeruntech")).toEqual(["blind"])
    expect(members(groups, "armutcom")).toEqual(["blind", "colleague"])
    expect(members(groups, "prontopro")).toEqual(["blind"])
  })

  it("merges another name of one company and shows the name people know", () => {
    const groups = groupCompanies([
      { company: "@anthropics", player: "a" },
      { company: "@Anthropic", player: "b" },
      { company: "Anthropic", player: "c" },
      { company: "@facebook", player: "d" },
      { company: "Meta", player: "e" },
      { company: "@Twitter", player: "f" }
    ])
    const anthropic = groups.find((group) => group.slug === "anthropics")
    expect(anthropic?.players).toEqual(["a", "b", "c"])
    expect(anthropic?.name).toBe("Anthropic")
    expect(anthropic?.org).toBe("anthropics")
    expect(groups.find((group) => group.slug === "facebook")).toMatchObject({
      name: "Meta (Facebook)",
      players: ["d", "e"]
    })
    expect(groups.find((group) => group.slug === "twitter")?.name).toBe("X (Twitter)")
    expect(groups.some((group) => group.slug === "anthropic" || group.slug === "meta")).toBe(false)
  })

  it("leaves out companies no one links to a GitHub account", () => {
    expect(groupCompanies([{ company: "Red Hat", player: "a" }])).toEqual([])
  })

  it("adds people who wrote the plain name to the league of the linked account", () => {
    const groups = groupCompanies([
      { company: "@acmecom", player: "linked" },
      { company: "Acme", player: "plain" }
    ])
    expect(members(groups, "acmecom")).toEqual(["linked", "plain"])
    expect(groups.find((group) => group.slug === "acmecom")?.aliases).toEqual(["acme"])
  })
})
