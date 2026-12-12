import { z } from "zod"

import { createApi } from "@/lib/api"

import { addPlayer } from "@/api/add-player.functions"
import { getDb } from "@/server/db.server"
import { githubApi } from "@/server/github.server"
import type { GithubIdentity } from "@/server/supabase-auth.server"

const githubUserSchema = z.object({
  id: z.number().int().positive(),
  login: z.string().regex(/^[a-zA-Z\d](?:[a-zA-Z\d]|-(?=[a-zA-Z\d])){0,38}$/),
  type: z.string(),
  avatar_url: z.url().startsWith("https://avatars.githubusercontent.com/").max(500),
  followers: z.number().int().nonnegative(),
  created_at: z.iso.datetime()
})

/** `isNew` is true when this sign-in created the account. */
type SyncedAccount = { githubId: number; login: string; isNew: boolean }

/** An organization or bot account tried to sign in; only personal accounts can. */
export class NotPersonalAccountError extends Error {
  constructor() {
    super("Yalnızca kişisel hesaplar giriş yapabilir")
    this.name = "NotPersonalAccountError"
  }
}

const insertedSchema = z.array(z.object({ inserted: z.boolean() })).length(1)

type GithubUser = z.infer<typeof githubUserSchema>

/**
 * The GitHub account that signed in. If this login has a key, GitHub is asked "who am I"; so another GitHub account
 * linked to the same Supabase user can't be picked by mistake. Without a key only a single
 * linked account is accepted; if there are several, the sign-in is rejected.
 */
async function getSignedInGithubUser(identity: GithubIdentity): Promise<GithubUser> {
  const { providerToken, githubIds } = identity
  const user = providerToken
    ? await createApi({
        baseUrl: "https://api.github.com",
        getHeaders: () => ({ Authorization: `bearer ${providerToken}`, "User-Agent": "gitscout" })
      }).get("/user", { schema: githubUserSchema, timeoutMs: 10_000 })
    : githubIds.length === 1
      ? await githubApi.get(`/user/${githubIds[0]}`, {
          schema: githubUserSchema,
          timeoutMs: 10_000
        })
      : null
  if (!user || !githubIds.includes(user.id)) throw new Error("GitHub kimliği eşleşmedi")
  return user
}

/**
 * After sign-in, reads the account from GitHub itself and saves it. Username, followers and account date
 * come from the server's GitHub API call, not from Supabase's user-visible metadata.
 */
export async function syncGithubAccount(identity: GithubIdentity): Promise<SyncedAccount> {
  const user = await getSignedInGithubUser(identity)
  if (user.type !== "User") throw new NotPersonalAccountError()

  const login = user.login.toLowerCase()
  const createdAt = new Date(user.created_at)

  const sql = getDb()
  const isNew = await sql.begin(async (tx) => {
    // If the username changed hands it's taken from the previous owner; the verified mark and country don't pass to the new owner.
    await tx`
      update accounts set login = null, updated_at = now()
      where login = ${login} and github_id <> ${user.id}
    `
    const rows = await tx`
      insert into accounts (github_id, auth_user_id, login, avatar_url, github_created_at, followers, eligible, verified_at)
      values (${user.id}, ${identity.authUserId}, ${login}, ${user.avatar_url}, ${createdAt}, ${user.followers}, true, now())
      on conflict (github_id) do update set
        auth_user_id = excluded.auth_user_id,
        login = excluded.login,
        avatar_url = excluded.avatar_url,
        github_created_at = excluded.github_created_at,
        followers = excluded.followers,
        -- Any personal account that signs in is verified; the first verification date is kept.
        eligible = true,
        verified_at = coalesce(accounts.verified_at, now()),
        updated_at = now()
      returning (xmax = 0) as inserted
    `
    // A row written by the insert itself has no xmax; one that went through `on conflict` does.
    const [row] = insertedSchema.parse(rows)
    return row?.inserted ?? false
  })

  // If there's no card it's created. The add limit or a GitHub error doesn't break sign-in; the profile page shows the add form.
  try {
    await addPlayer({ data: { username: login } })
  } catch (error) {
    console.error("[auth] giriş yapan kişinin kartı eklenemedi", error)
  }

  return { githubId: user.id, login, isNew }
}
