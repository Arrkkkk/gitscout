import { beforeEach, describe, expect, it, vi } from "vitest"

import { getDb } from "@/server/db.server"
import { removeLeague, removeLeagueMember } from "@/server/league-store.server"

vi.mock("@/server/db.server", () => ({ getDb: vi.fn() }))

type Query = { text: string; values: unknown[] }

/**
 * A stand-in for the transaction: records each query and answers from `rows`, matched on the query's text,
 * so the tests can check which rows a caller is allowed to delete.
 */
function fakeDb(rows: (text: string) => unknown[]) {
  const queries: Query[] = []
  const tx = (strings: TemplateStringsArray, ...values: unknown[]) => {
    const text = strings.join("?").replace(/\s+/g, " ").trim()
    queries.push({ text, values })
    return Promise.resolve(rows(text))
  }
  vi.mocked(getDb).mockReturnValue({
    begin: (fn: (t: typeof tx) => unknown) => fn(tx)
  } as unknown as ReturnType<typeof getDb>)
  return queries
}

const deletes = (queries: Query[]) => queries.filter((q) => q.text.startsWith("delete"))
const owner = 1
const member = 2
const code = "abcdefgh23"

describe("removeLeague", () => {
  beforeEach(() => vi.clearAllMocks())

  it("lets only the owner delete, and answers a stranger as if the league did not exist", async () => {
    const queries = fakeDb((text) =>
      text.startsWith("select owner_id") ? [{ owner_id: owner }] : []
    )

    await expect(removeLeague(member, code)).resolves.toBe("not-found")
    expect(deletes(queries)).toEqual([])
  })

  it("keeps a league that still has members", async () => {
    const queries = fakeDb((text) => {
      if (text.startsWith("select owner_id")) return [{ owner_id: owner }]
      if (text.startsWith("select m.github_id")) return [{ github_id: member }]
      return []
    })

    await expect(removeLeague(owner, code)).resolves.toBe("has-members")
    expect(deletes(queries)).toEqual([])
  })

  it("deletes the owner's empty league", async () => {
    const queries = fakeDb((text) =>
      text.startsWith("select owner_id") ? [{ owner_id: owner }] : []
    )

    await expect(removeLeague(owner, code)).resolves.toBe("ok")
    expect(deletes(queries)).toEqual([
      { text: "delete from leagues where code = ?", values: [code] }
    ])
  })
})

describe("removeLeagueMember", () => {
  beforeEach(() => vi.clearAllMocks())

  it("removes only the caller's own membership", async () => {
    const queries = fakeDb((text) => {
      if (text.startsWith("select owner_id")) return [{ owner_id: owner }]
      if (text.startsWith("delete from league_members")) return [1]
      return []
    })

    await expect(removeLeagueMember(member, code)).resolves.toBe(true)
    expect(deletes(queries)).toEqual([
      {
        text: "delete from league_members where code = ? and github_id = ? returning 1",
        values: [code, member]
      }
    ])
    expect(queries.some((q) => q.text.startsWith("update leagues"))).toBe(false)
  })

  it("hands the league to the next member when the owner leaves", async () => {
    const queries = fakeDb((text) => {
      if (text.startsWith("select owner_id")) return [{ owner_id: owner }]
      if (text.startsWith("select m.github_id")) return [{ github_id: member }]
      if (text.startsWith("delete from league_members")) return [1]
      return []
    })

    await expect(removeLeagueMember(owner, code)).resolves.toBe(true)
    expect(queries.find((q) => q.text.startsWith("update leagues"))?.values).toEqual([member, code])
    expect(deletes(queries).map((q) => q.values)).toEqual([[code, owner]])
  })
})
