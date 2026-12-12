import { describe, expect, it } from "vitest"

import { profileCompletion } from "@/helpers/profile-completion"

const empty = { favoriteTeam: null, country: null, city: "", birthDate: "", dreamTeam: [] }

describe("profileCompletion", () => {
  it("boş profil sıfırdır ve bütün alanları eksik sayar", () => {
    expect(profileCompletion(empty)).toEqual({
      done: 0,
      total: 5,
      percent: 0,
      missing: ["favoriteTeam", "country", "city", "birthDate", "dreamTeam"]
    })
  })

  it("GitHub konumundan gelen ülke dolu sayılır", () => {
    expect(profileCompletion({ ...empty, country: "TR" }).missing).not.toContain("country")
  })

  it("yalnızca boşluktan oluşan şehir dolu sayılmaz", () => {
    expect(profileCompletion({ ...empty, city: "  " }).missing).toContain("city")
  })

  it("her alan doluysa yüzde yüzdür", () => {
    const full = profileCompletion({
      favoriteTeam: "besiktas",
      country: "TR",
      city: "İzmir",
      birthDate: "1990-05-01",
      dreamTeam: ["ada"]
    })

    expect(full.percent).toBe(100)
    expect(full.missing).toEqual([])
  })

  it("yüzdeyi aşağı yuvarlar", () => {
    expect(profileCompletion({ ...empty, city: "İzmir" }).percent).toBe(20)
    expect(profileCompletion({ ...empty, city: "İzmir", birthDate: "1990-05-01" }).percent).toBe(40)
  })
})
