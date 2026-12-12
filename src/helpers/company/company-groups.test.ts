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
