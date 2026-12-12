import { BarChart3, FolderGit2, UserRound } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

import { SESSION } from "@/constants/account.constants"
import { FRIEND_LEAGUE_PUBLIC_MIN } from "@/constants/league.constants"

import * as m from "@/paraglide/messages.js"

type Visibility = "public" | "link" | "gitscout" | "you" | "nobody"

type PrivacyRow = {
  id: string
  name: string
  /** What exactly is kept, when the name alone doesn't say it. */
  detail?: string
  visibility: Visibility
  /** A short qualifier the badge can't carry. */
  note?: string
  why: string
  keep: string
}

type PrivacyGroup = {
  id: string
  title: string
  lead: string
  icon: LucideIcon
  rows: PrivacyRow[]
  /** Longer exceptions, kept out of the table so its cells stay short. */
  footnote?: string
}

/** Same hues as the rest of the page: everyone green, limited audiences blue, only you amber, nobody grey. */
const VISIBILITY_TONES: Record<Visibility, string> = {
  public: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/25 dark:text-emerald-400",
  link: "bg-sky-500/10 text-sky-600 ring-sky-500/25 dark:text-sky-400",
  gitscout: "bg-sky-500/10 text-sky-600 ring-sky-500/25 dark:text-sky-400",
  you: "bg-amber-500/10 text-amber-600 ring-amber-500/25 dark:text-amber-400",
  nobody: "bg-muted text-muted-foreground ring-border"
}

const visibilityLabel = (visibility: Visibility): string =>
  ({
    public: m.about_privacy_vis_public,
    link: m.about_privacy_vis_link,
    gitscout: m.about_privacy_vis_gitscout,
    you: m.about_privacy_vis_you,
    nobody: m.about_privacy_vis_nobody
  })[visibility]()

/**
 * Grouped by where the data comes from, so each group answers "did I give this?". Messages are read at render
 * time, so the list follows the current language.
 */
function privacyGroups(): PrivacyGroup[] {
  return [
    {
      id: "github",
      title: m.about_privacy_group_github(),
      lead: m.about_privacy_group_github_lead(),
      icon: FolderGit2,
      footnote: m.about_privacy_group_github_note(),
      rows: [
        {
          id: "github",
          name: m.about_privacy_github_name(),
          detail: m.about_privacy_github(),
          visibility: "public",
          why: m.about_privacy_github_why(),
          keep: m.about_privacy_github_keep()
        },
        {
          id: "ai-assist",
          name: m.about_privacy_ai_name(),
          detail: m.about_privacy_ai(),
          visibility: "public",
          note: m.about_privacy_ai_note(),
          why: m.about_privacy_ai_why(),
          keep: m.about_privacy_ai_keep()
        },
        {
          id: "company",
          name: m.about_privacy_company_name(),
          detail: m.about_privacy_company(),
          visibility: "public",
          note: m.about_privacy_company_note(),
          why: m.about_privacy_company_why(),
          keep: m.about_privacy_company_keep()
        }
      ]
    },
    {
      id: "given",
      title: m.about_privacy_group_given(),
      lead: m.about_privacy_group_given_lead(),
      icon: UserRound,
      footnote: m.about_privacy_group_given_note({ count: FRIEND_LEAGUE_PUBLIC_MIN }),
      rows: [
        {
          id: "email",
          name: m.about_privacy_email_name(),
          visibility: "nobody",
          why: m.about_privacy_email_why(),
          keep: m.about_privacy_email_keep()
        },
        {
          id: "public-fields",
          name: m.about_privacy_public_fields_name(),
          visibility: "public",
          why: m.about_privacy_public_fields_why(),
          keep: m.about_privacy_public_fields_keep()
        },
        {
          id: "private-fields",
          name: m.about_privacy_private_fields_name(),
          visibility: "you",
          why: m.about_privacy_private_fields_why(),
          keep: m.about_privacy_private_fields_keep()
        },
        {
          id: "league",
          name: m.about_privacy_league_name(),
          detail: m.about_privacy_league(),
          visibility: "link",
          why: m.about_privacy_league_why(),
          keep: m.about_privacy_league_keep()
        }
      ]
    },
    {
      id: "site",
      title: m.about_privacy_group_site(),
      lead: m.about_privacy_group_site_lead(),
      icon: BarChart3,
      rows: [
        {
          id: "session",
          name: m.about_privacy_session_name(),
          detail: m.about_privacy_session_detail(),
          visibility: "you",
          note: m.about_privacy_session_note(),
          why: m.about_privacy_session_why(),
          keep: m.about_privacy_session_keep({ days: SESSION.maxAgeDays })
        },
        {
          id: "ip",
          name: m.about_privacy_ip_name(),
          detail: m.about_privacy_ip(),
          visibility: "nobody",
          why: m.about_privacy_ip_why(),
          keep: m.about_privacy_ip_keep()
        },
        {
          id: "visits",
          name: m.about_privacy_visits_name(),
          detail: m.about_privacy_visits_detail(),
          visibility: "gitscout",
          why: m.about_privacy_visits_why(),
          keep: m.about_privacy_visits_keep()
        },
        {
          id: "days",
          name: m.about_privacy_days_name(),
          detail: m.about_privacy_days(),
          visibility: "gitscout",
          why: m.about_privacy_days_why(),
          keep: m.about_privacy_days_keep()
        },
        {
          id: "rating-lookups",
          name: m.about_privacy_lookups_name(),
          detail: m.about_privacy_lookups(),
          visibility: "gitscout",
          why: m.about_privacy_lookups_why(),
          keep: m.about_privacy_lookups_keep()
        }
      ]
    }
  ]
}

function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        VISIBILITY_TONES[visibility]
      )}
    >
      {visibilityLabel(visibility)}
    </span>
  )
}

function RowName({ row }: { row: PrivacyRow }) {
  return (
    <>
      <p className="text-sm font-medium text-balance">{row.name}</p>
      {row.detail ? (
        <p className="text-xs/5 text-balance text-muted-foreground">{row.detail}</p>
      ) : null}
    </>
  )
}

function RowNote({ row }: { row: PrivacyRow }) {
  return row.note ? (
    <p className="text-xs/5 text-balance text-muted-foreground">{row.note}</p>
  ) : null
}

const headClass = "px-4 py-2 text-left text-xs font-medium text-balance text-muted-foreground"
const cellClass = "px-4 py-3 align-top text-sm text-balance"

/**
 * What Gitscout keeps: three groups stacked full width, each a table with text column headings (data, who sees
 * it, why, how long). On phones each row stacks into the name and a small label grid instead.
 */
export function PrivacyGroups() {
  return (
    <div className="flex flex-col gap-6">
      {privacyGroups().map((group) => (
        <section
          key={group.id}
          aria-labelledby={`privacy-${group.id}`}
          className="surface overflow-hidden"
        >
          <header className="flex items-center gap-3 border-b px-4 py-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
              <group.icon aria-hidden className="size-4.5" />
            </span>
            <span className="flex flex-col">
              <h2 id={`privacy-${group.id}`} className="text-sm font-semibold text-balance">
                {group.title}
              </h2>
              <span className="text-xs text-balance text-muted-foreground">{group.lead}</span>
            </span>
          </header>

          <table className="w-full table-fixed border-collapse max-md:hidden">
            <colgroup>
              <col className="w-[34%]" />
              <col className="w-[22%]" />
              <col className="w-[26%]" />
              <col className="w-[18%]" />
            </colgroup>
            <thead className="border-b bg-muted/30">
              <tr>
                <th scope="col" className={headClass}>
                  {m.about_privacy_col_data()}
                </th>
                <th scope="col" className={headClass}>
                  {m.about_privacy_col_who()}
                </th>
                <th scope="col" className={headClass}>
                  {m.about_privacy_col_why()}
                </th>
                <th scope="col" className={headClass}>
                  {m.about_privacy_col_keep()}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {group.rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row" className={cn(cellClass, "text-left font-normal")}>
                    <RowName row={row} />
                  </th>
                  <td className={cellClass}>
                    <span className="flex flex-col items-start gap-1">
                      <VisibilityBadge visibility={row.visibility} />
                      <RowNote row={row} />
                    </span>
                  </td>
                  <td className={cn(cellClass, "text-foreground/80")}>{row.why}</td>
                  <td className={cn(cellClass, "text-foreground/80")}>{row.keep}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="divide-y md:hidden">
            {group.rows.map((row) => (
              <li key={row.id} className="flex flex-col gap-2 px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <RowName row={row} />
                  </div>
                  <VisibilityBadge visibility={row.visibility} />
                </div>
                <RowNote row={row} />
                <dl className="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1 text-xs/5 text-balance">
                  <dt className="text-muted-foreground">{m.about_privacy_col_why()}</dt>
                  <dd className="text-balance text-foreground/80">{row.why}</dd>
                  <dt className="text-muted-foreground">{m.about_privacy_col_keep()}</dt>
                  <dd className="text-balance text-foreground/80">{row.keep}</dd>
                </dl>
              </li>
            ))}
          </ul>

          {group.footnote ? (
            <p className="border-t bg-muted/20 px-4 py-2.5 text-xs/5 text-balance text-muted-foreground">
              {group.footnote}
            </p>
          ) : null}
        </section>
      ))}
    </div>
  )
}
