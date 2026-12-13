import { z } from "zod"

import { createApi } from "@/lib/api"

import { addPlayerOnServer } from "@/server/add-player.server"
import { getDb } from "@/server/db.server"
import { fetchPrimaryEmail } from "@/server/github-oauth.server"
import { githubApi } from "@/server/github.server"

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
 * Who signed in, as each sign-in path knows it. The direct GitHub path has only the access token: the token's owner
 * is the account. The Supabase path also has its user id and the GitHub ids linked to it, and its token may be missing.
 */
export type SignInIdentity = {
  authUserId: string | null
  githubIds: number[] | null
  accessToken: string | null
}

/**
 * The GitHub account that signed in. If this login has a key, GitHub is asked "who am I"; so another GitHub account
 * linked to the same Supabase user can't be picked by mistake. Without a key only a single
 * linked account is accepted; if there are several, the sign-in is rejected.
 */
async function getSignedInGithubUser(identity: SignInIdentity): Promise<GithubUser> {
  const { accessToken, githubIds } = identity
  const user = accessToken
    ? await createApi({
        baseUrl: "https://api.github.com",
        getHeaders: () => ({ Authorization: `bearer ${accessToken}`, "User-Agent": "gitscout" })
      }).get("/user", { schema: githubUserSchema, timeoutMs: 10_000 })
    : githubIds?.length === 1
      ? await githubApi.get(`/user/${githubIds[0]}`, {
          schema: githubUserSchema,
          timeoutMs: 10_000
        })
      : null
  // Without linked ids (direct path) the token's owner is the account; with them, the owner must be one of them.
  if (!user || (githubIds && !githubIds.includes(user.id))) {
    throw new Error("GitHub kimliği eşleşmedi")
  }
  return user
}

/** The email for the emails the person allows. A failure here never costs the sign-in; the stored one is kept. */
async function readEmail(accessToken: string | null): Promise<string | null> {
  if (!accessToken) return null
  try {
    return await fetchPrimaryEmail(accessToken)
  } catch (error) {
    console.error("[auth] e-posta okunamadı", error)
    return null
  }
}

/**
 * After sign-in, reads the account from GitHub itself and saves it. Username, followers and account date
 * come from the server's GitHub API call, not from Supabase's user-visible metadata.
 */
export async function syncGithubAccount(identity: SignInIdentity): Promise<SyncedAccount> {
  const user = await getSignedInGithubUser(identity)
  if (user.type !== "User") throw new NotPersonalAccountError()
  const email = await readEmail(identity.accessToken)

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
      insert into accounts (github_id, auth_user_id, login, avatar_url, github_created_at, followers, eligible, verified_at, email)
      values (${user.id}, ${identity.authUserId}, ${login}, ${user.avatar_url}, ${createdAt}, ${user.followers}, true, now(), ${email})
      on conflict (github_id) do update set
        -- The direct path has no Supabase user or may miss the email; the stored values are kept then.
        auth_user_id = coalesce(excluded.auth_user_id, accounts.auth_user_id),
        email = coalesce(excluded.email, accounts.email),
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
    await addPlayerOnServer(login)
  } catch (error) {
    console.error("[auth] giriş yapan kişinin kartı eklenemedi", error)
  }

  return { githubId: user.id, login, isNew }
}
