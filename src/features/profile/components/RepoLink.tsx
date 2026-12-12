import type { ReactNode } from "react"

import { trackEvent } from "@/lib/analytics"

/** Stands in for the repo name in a translated sentence, so the link can take its place. */
const REPO_TOKEN = "⁣repo⁣"

type RepoLinkProps = {
  /** "owner/name", as GitHub addresses it. */
  fullName: string
  /** What the sentence shows: the name alone for the player's own repo, "owner/name" otherwise. */
  label: string
  /** Whose profile the link sits on, for the click event. */
  login: string
}

/** A repo named in the scouting report, opening on GitHub like the profile's top repos do. */
export function RepoLink({ fullName, label, login }: RepoLinkProps) {
  return (
    <a
      href={`https://github.com/${fullName}`}
      target="_blank"
      rel="noreferrer"
      title={fullName}
      onClick={() =>
        trackEvent({ name: "player_link_clicked", login, link: "repo", placement: "profile" })
      }
      className="font-medium break-all text-foreground underline decoration-muted-foreground/50 underline-offset-4 transition-colors hover:decoration-foreground"
    >
      {label}
    </a>
  )
}

/**
 * A translated sentence with its repo name as a link: `format` gets a placeholder for `{repo}`, which is
 * swapped for the link. The placeholder is invisible, so a message without `{repo}` still reads right.
 */
export function WithRepoLink({
  format,
  link
}: {
  format: (repo: string) => string
  link: ReactNode
}) {
  const [before = "", after = ""] = format(REPO_TOKEN).split(REPO_TOKEN)
  return (
    <span>
      {before}
      {link}
      {after}
    </span>
  )
}
