import { describe, expect, it } from "vitest"

import type { ListPlayer, ScoredPlayer } from "@/types/player.types"

import { benchmarkPool, computeBenchmarks } from "@/helpers/scoring/benchmarks"

const player = (login: string, commits: number): ScoredPlayer =>
  ({
    login,
    year: { commits, prs: 0, reviews: 0, issues: 0, activeDays: 0, longestStreak: 0 },
    career: { followers: 0, stars: 0, contributions: 0 }
  }) as ScoredPlayer

const commitsOf = (target: ScoredPlayer, all: ScoredPlayer[]) =>
  computeBenchmarks(target, all).find((item) => item.key === "commits")

describe("computeBenchmarks", () => {
  it("diğerlerinin ne kadarının önünde olduğunu verir", () => {
    const all = [player("a", 10), player("b", 100), player("c", 1000), player("d", 50)]
    const result = commitsOf(all[1] ?? player("x", 0), all)
    expect(result?.aheadShare).toBeCloseTo(2 / 3)
  })

  it("eşit değerdekilerin yarısını geride sayar", () => {
    const all = [player("a", 5), player("b", 5), player("c", 5)]
    expect(commitsOf(all[0] ?? player("x", 0), all)?.aheadShare).toBe(0.5)
  })

  it("kıyaslanacak kimse yoksa pay boş kalır", () => {
    const only = player("a", 5)
    expect(commitsOf(only, [only])?.aheadShare).toBeNull()
  })
})

describe("benchmarkPool", () => {
  const many = (position: string, count: number) =>
    Array.from(
      { length: count },
      (_, index) => ({ login: `${position}${index}`, position }) as ListPlayer
    )

  it("compares within the position once it is large enough", () => {
    const all = [...many("Frontend", 150), ...many("Backend", 20)]
    const pool = benchmarkPool({ position: "Frontend" }, all)
    expect(pool.position).toBe("Frontend")
    expect(pool.players).toHaveLength(150)
  })

  it("falls back to everyone for a small position", () => {
    const all = [...many("Frontend", 150), ...many("DevOps", 20)]
    const pool = benchmarkPool({ position: "DevOps" }, all)
    expect(pool.position).toBeNull()
    expect(pool.players).toHaveLength(170)
  })
})
