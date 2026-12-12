import type { SocialLinks } from "@/types/player.types"

type SocialLinksInput = {
  websiteUrl: string | null
  accounts: { url: string }[]
}

/** GitHub lets people leave out the scheme; anything that isn't a plain web address is dropped. */
function parseWebUrl(value: string): URL | null {
  const text = value.trim()
  const address = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`
  if (!URL.canParse(address)) return null
  const url = new URL(address)
  if (url.protocol !== "https:" && url.protocol !== "http:") return null
  if (!url.hostname.includes(".") || url.username || url.password) return null
  return url
}

const isHost = (url: URL, host: string) =>
  url.hostname === host || url.hostname.endsWith(`.${host}`)

function linkedinUrl(url: URL): string | null {
  if (!isHost(url, "linkedin.com")) return null
  const slug = /^\/in\/([^/]+)/.exec(url.pathname)?.[1]
  return slug ? `https://www.linkedin.com/in/${slug}/` : null
}

function xUrl(url: URL): string | null {
  if (!isHost(url, "x.com") && !isHost(url, "twitter.com")) return null
  const handle = /^\/@?(\w{1,15})\/?$/.exec(url.pathname)?.[1]
  return handle ? `https://x.com/${handle}` : null
}

/** Other hosts the website field is never used for: these have their own icon or the page links them already. */
const PROFILE_HOSTS = ["linkedin.com", "x.com", "twitter.com", "github.com"]

/**
 * The website, X and LinkedIn addresses on a GitHub profile. Networks are recognised by address, not by
 * GitHub's provider name: some people save LinkedIn as a generic link or put it in the website field.
 */
export function socialLinks({ websiteUrl, accounts }: SocialLinksInput): SocialLinks {
  const website = websiteUrl ? parseWebUrl(websiteUrl) : null
  // Accounts come first: the dedicated field is a surer sign than the website.
  const urls = [...accounts.map((account) => parseWebUrl(account.url)), website].filter(
    (url): url is URL => url !== null
  )
  const firstOf = (read: (url: URL) => string | null) => {
    for (const url of urls) {
      const found = read(url)
      if (found) return found
    }
    return undefined
  }

  const x = firstOf(xUrl)
  const linkedin = firstOf(linkedinUrl)
  return {
    ...(website && !PROFILE_HOSTS.some((host) => isHost(website, host))
      ? { website: website.href }
      : {}),
    ...(x ? { x } : {}),
    ...(linkedin ? { linkedin } : {})
  }
}
