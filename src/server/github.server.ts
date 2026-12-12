import { createApi } from "@/lib/api"

import { serverEnv } from "@/env.server"

/** Server only: the token must not enter the client bundle. */
export const githubApi = createApi({
  baseUrl: "https://api.github.com",
  getHeaders: () => ({
    ...(serverEnv.GITHUB_TOKEN ? { Authorization: `bearer ${serverEnv.GITHUB_TOKEN}` } : {}),
    "User-Agent": "gitscout"
  })
})

export const hasGithubToken = () => Boolean(serverEnv.GITHUB_TOKEN)
