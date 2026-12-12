import { Link } from "@tanstack/react-router"
import { ChevronDown, ExternalLink, Trophy } from "lucide-react"

import type { ProfileCompany } from "@/types/league.types"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { CompanyLogo } from "@/components/shared/CompanyLogo"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { GithubLight } from "@/components/ui/svgs/githubLight"
import * as m from "@/paraglide/messages.js"

const LINK_CLASS =
  "inline-flex min-h-6 items-center gap-1.5 rounded-sm text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"

const githubUrl = (org: string) => `https://github.com/${encodeURIComponent(org)}`

const trackLeague = () => trackEvent({ name: "cta_clicked", placement: "profile_company_link" })

/**
 * The companies on the player's GitHub profile, beside their country. A company with a league page opens a menu
 * with that page and its GitHub account; one with only an account links there; a plain name is text.
 */
export function CompanyLinks({ companies }: { companies: readonly ProfileCompany[] }) {
  return (
    <ul
      aria-label={m.company_links_label()}
      className="flex flex-wrap items-center gap-x-3 gap-y-1"
    >
      {companies.map((company) => (
        <li key={company.slug ?? company.org ?? company.name}>
          <CompanyItem company={company} />
        </li>
      ))}
    </ul>
  )
}

function CompanyItem({ company }: { company: ProfileCompany }) {
  const content = (
    <>
      <CompanyLogo name={company.name} logo={company.logo} size={16} />
      {company.name}
    </>
  )
  if (company.slug && company.org) {
    return <CompanyMenu company={company} slug={company.slug} org={company.org} />
  }
  if (company.slug) {
    return (
      <Link
        to="/{-$lang}/league/c/$slug"
        params={{ lang: getLangParam(), slug: company.slug }}
        aria-label={m.company_link_label({ name: company.name })}
        onClick={trackLeague}
        className={LINK_CLASS}
      >
        {content}
      </Link>
    )
  }
  if (company.org) {
    return (
      <a
        href={githubUrl(company.org)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={m.company_github_link({ name: company.name })}
        className={LINK_CLASS}
      >
        {content}
      </a>
    )
  }
  return (
    <span className="inline-flex min-h-6 items-center gap-1.5 text-xs text-muted-foreground">
      {content}
    </span>
  )
}

/** The league page first, since that is where the profile wants to send people, then the GitHub account. */
function CompanyMenu({
  company,
  slug,
  org
}: {
  company: ProfileCompany
  slug: string
  org: string
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex min-h-6 cursor-pointer items-center gap-1.5 rounded-sm text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-popup-open:text-foreground">
        <CompanyLogo name={company.name} logo={company.logo} size={16} />
        {company.name}
        <ChevronDown aria-hidden className="size-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-auto min-w-52">
        <DropdownMenuGroup className="flex flex-col gap-0.5">
          <DropdownMenuItem
            onClick={trackLeague}
            render={<Link to="/{-$lang}/league/c/$slug" params={{ lang: getLangParam(), slug }} />}
            className="cursor-pointer gap-3 py-2 text-xs"
          >
            <Trophy aria-hidden className="size-4" />
            {m.company_link_label({ name: company.name })}
          </DropdownMenuItem>
          <DropdownMenuItem
            render={<a href={githubUrl(org)} target="_blank" rel="noopener noreferrer" />}
            className="cursor-pointer gap-3 py-2 text-xs"
          >
            <GithubLight aria-hidden className="size-4 dark:invert" />
            <span className="flex-1">{m.company_github_link({ name: company.name })}</span>
            <ExternalLink
              aria-hidden
              className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-data-highlighted/dropdown-menu-item:opacity-100"
            />
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
