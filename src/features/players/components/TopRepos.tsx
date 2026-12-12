import { FolderGit2, GitFork, Star } from "lucide-react"

import type { ScoredPlayer } from "@/types/player.types"

import { trackEvent } from "@/lib/analytics"

import { LanguageIcon } from "@/components/shared/icons/LanguageIcon"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type TopReposProps = {
  /** The profile's player, for the repo click's analytics. */
  login: string
  repos: ScoredPlayer["topRepos"]
}

/** Most-starred public repos: shows the work behind the card. */
export function TopRepos({ login, repos }: TopReposProps) {
  const number = new Intl.NumberFormat(getLocale(), {
    notation: "compact",
    maximumFractionDigits: 1
  })

  return (
    <section className="surface flex flex-col overflow-hidden" aria-labelledby="repos-heading">
      <h2 id="repos-heading" className="px-4 pt-4 pb-2 text-sm font-medium">
        {m.top_repos()}
      </h2>
      {repos.length === 0 ? (
        // Fills the card beside the radar without making the row taller than the radar.
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 pt-2 pb-4 text-center">
          <span className="flex size-9 items-center justify-center rounded-full bg-muted">
            <FolderGit2 aria-hidden className="size-4.5 text-muted-foreground" />
          </span>
          <p className="text-sm font-medium">{m.top_repos_empty()}</p>
          <p className="max-w-64 text-xs text-balance text-muted-foreground">
            {m.top_repos_empty_hint()}
          </p>
          <a
            href="https://github.com/new"
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              trackEvent({
                name: "outbound_clicked",
                target: "github_new_repo",
                placement: "profile"
              })
            }
            className="rounded-sm text-xs font-medium underline underline-offset-4 outline-none hover:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            {m.top_repos_create()}
            <span className="sr-only"> {m.new_tab()}</span>
          </a>
        </div>
      ) : (
        // On wide screens the radar height is split in three: with few repos the rows do not stretch and the bottom stays empty.
        <ul className="flex flex-1 flex-col divide-y border-t lg:grid lg:grid-rows-3">
          {repos.map((repo) => {
            // In their own repo the owner is this player already; in a repo they contributed to, the product's owner is shown too.
            const [owner = "", name = repo.fullName] = repo.fullName.split("/")
            return (
              <li key={repo.fullName} className="flex flex-1">
                <a
                  href={`https://github.com/${repo.fullName}`}
                  target="_blank"
                  rel="noreferrer"
                  title={repo.fullName}
                  onClick={() =>
                    trackEvent({
                      name: "player_link_clicked",
                      login,
                      link: "repo",
                      placement: "profile"
                    })
                  }
                  className="flex w-full flex-col justify-center gap-1.5 px-4 py-3 text-sm outline-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <LanguageIcon name={repo.language} />
                    <span lang="en" className="truncate font-medium">
                      <span aria-hidden className="text-muted-foreground">
                        {repo.isOrg ? owner : null}/
                      </span>
                      {name}
                    </span>
                    {repo.isOrg ? (
                      <span className="shrink-0 rounded-sm bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                        {m.repo_contrib()}
                      </span>
                    ) : null}
                  </span>
                  <span className="flex items-center gap-3 font-mono text-xs text-muted-foreground tabular-nums">
                    <span className="flex items-center gap-1">
                      <Star aria-hidden className="size-3.5" />
                      <span className="sr-only">{m.stars_label()}</span>
                      {number.format(repo.stars)}
                    </span>
                    <span className="flex items-center gap-1">
                      <GitFork aria-hidden className="size-3.5" />
                      <span className="sr-only">{m.forks_label()}</span>
                      {number.format(repo.forks)}
                    </span>
                  </span>
                  <span className="sr-only">
                    {" "}
                    {repo.fullName} {m.new_tab()}
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
