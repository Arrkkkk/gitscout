import { describe, expect, it } from "vitest"

import {
  companyName,
  companyNames,
  handleRoot,
  pickCompanyLabel,
  pickCompanyOrg,
  profileCompanies
} from "@/helpers/company/company-name"

const slugOf = (raw: string) => companyName(raw)?.slug ?? null

describe("companyName", () => {
  it("puts another name of one company in its league", () => {
    expect(companyName("Anthropic")).toEqual({ slug: "anthropics", label: "Anthropic", org: null })
    expect(companyName("@anthropic")).toEqual({
      slug: "anthropics",
      label: "anthropic",
      org: "anthropics"
    })
    expect(slugOf("@anthropics")).toBe("anthropics")
    expect(slugOf("Meta")).toBe("facebook")
    expect(slugOf("Twitter Inc.")).toBe("twitter")
  })

  it("gives one slug to the spellings of one employer", () => {
    for (const raw of [
      "@trendyol",
      "@Trendyol",
      "Trendyol",
      "Trendyol Group",
      "Trendyol Tech",
      "Trendyol 🧡",
      "@Trendyol  | Software Developer"
    ]) {
      expect(slugOf(raw)).toBe("trendyol")
    }
    expect(slugOf("Microsoft Corporation")).toBe("microsoft")
    expect(slugOf("Microsoft (@Microsoft)")).toBe("microsoft")
    expect(slugOf("Red Hat Inc.")).toBe("red-hat")
    expect(slugOf("hepsiburada.com")).toBe("hepsiburada")
    expect(slugOf("https://vercel.com")).toBe("vercel")
  })

  it("takes the first @org or the first part of a list", () => {
    expect(slugOf("next.js team @vercel")).toBe("vercel")
    expect(slugOf("@vercel | @nuxt")).toBe("vercel")
    expect(slugOf("@github @goreleaser")).toBe("github")
    expect(slugOf("@jotform, @habersistemim")).toBe("jotform")
    expect(slugOf("Apple, CS@Stevens Institute of Technology")).toBe("apple")
  })

  it("leaves out schools, working alone and pages on other sites", () => {
    for (const raw of [
      "Boğaziçi University",
      "Boğaziçi University @bouncmpe",
      "Bozok University Student",
      "freelance",
      "Consultant & Freelancer",
      "Self-employed",
      "Myself",
      "https://github.com/jsmini",
      "",
      "   "
    ]) {
      expect(slugOf(raw)).toBeNull()
    }
  })

  it("keeps Turkish letters in the name and plain letters in the slug", () => {
    expect(companyName("Koç Holding")).toEqual({
      slug: "koc-holding",
      label: "Koç Holding",
      org: null
    })
    expect(companyName("HAVELSAN")).toEqual({ slug: "havelsan", label: "HAVELSAN", org: null })
  })
})

describe("pickCompanyLabel", () => {
  it("picks the most used spelling, a capitalised one on a tie", () => {
    expect(pickCompanyLabel(["trendyol", "Trendyol", "Trendyol"])).toBe("Trendyol")
    expect(pickCompanyLabel(["vercel", "vercel", "Vercel"])).toBe("Vercel")
    expect(pickCompanyLabel(["laravel", "laravel"])).toBe("Laravel")
    expect(pickCompanyLabel(["openai", "OpenAI", "Google"])).toBe("OpenAI")
  })
})

describe("handleRoot", () => {
  it("finds the plain name inside an account name", () => {
    expect(handleRoot("acmecom")).toBe("acme")
    expect(handleRoot("acmetech")).toBe("acme")
    expect(handleRoot("acme-team")).toBe("acme")
    expect(handleRoot("acme-ai")).toBe("acme")
  })

  it("gives nothing when no ending is cut or too little is left", () => {
    expect(handleRoot("acme")).toBeNull()
    expect(handleRoot("xcom")).toBeNull()
    expect(handleRoot("abio")).toBeNull()
  })
})

describe("pickCompanyOrg", () => {
  it("takes the @org most people link to, even when only one does", () => {
    expect(companyName("@Trendyol | Developer")?.org).toBe("Trendyol")
    expect(companyName("Trendyol Group")?.org).toBeNull()
    expect(pickCompanyOrg(["Trendyol", "trendyol", "TY", null])).toBe("Trendyol")
    expect(pickCompanyOrg(["Trendyol", null, null])).toBe("Trendyol")
    expect(pickCompanyOrg([null, null])).toBeNull()
  })
})

describe("companyNames", () => {
  it("lists every @org in the field, or the one name without a handle", () => {
    expect(companyNames("@homeruntech @armutcom @ProntoPro ").map((name) => name.org)).toEqual([
      "homeruntech",
      "armutcom",
      "ProntoPro"
    ])
    expect(companyNames("@iyilang @kemalcr").map((name) => name.slug)).toEqual([
      "iyilang",
      "kemalcr"
    ])
    expect(companyNames("Trendyol Group")).toEqual([
      { slug: "trendyol", label: "Trendyol", org: null }
    ])
    expect(companyNames("Freelancer")).toEqual([])
  })
})

describe("profileCompanies", () => {
  it("links an @org to its league page and leaves a plain name as text", () => {
    expect(profileCompanies("@hepsiburada ")).toEqual([
      {
        name: "Hepsiburada",
        org: "hepsiburada",
        logo: "https://github.com/hepsiburada.png",
        slug: "hepsiburada"
      }
    ])
    expect(profileCompanies("Acme Corp")).toEqual([
      { name: "Acme", org: null, logo: null, slug: null }
    ])
    expect(profileCompanies(null)).toEqual([])
  })
})
