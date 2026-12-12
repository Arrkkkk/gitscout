import type { ReactNode } from "react"

import { ChevronDown, ExternalLink, Globe, Link2 } from "lucide-react"

import type { SocialLinks as SocialLinkUrls } from "@/types/player.types"
import type { PlayerLink } from "@/schemas/analytics.schema"

import { trackEvent } from "@/lib/analytics"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { GithubLight } from "@/components/ui/svgs/githubLight"
import { Linkedin } from "@/components/ui/svgs/linkedin"
import { X } from "@/components/ui/svgs/x"
import { XDark } from "@/components/ui/svgs/xDark"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import * as m from "@/paraglide/messages.js"

/** Written by the player on GitHub, so search engines shouldn't count these links as our endorsement. */
const PLAYER_LINK_REL = "noreferrer nofollow ugc"

type SocialLinksProps = {
  login: string
  links?: SocialLinkUrls
  /**
   * The player's name. When given, the links fold into one "Links" menu headed by it, website first, so they
   * read as the player's and not the site's.
   */
  owner?: string
}

/** The address a link opens, without the scheme, `www.` or a trailing slash: `github.com/ada`. */
const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")

type LinkItem = {
  /** Which link it is, for the click's analytics. */
  link: PlayerLink
  label: string
  url: string | undefined
  icon: ReactNode
  rel?: string
}
type ResolvedLinkItem = LinkItem & { url: string }

/** A player's own links, on the profile and the duel page: always GitHub, then the website, X and LinkedIn when known. */
export function SocialLinks({ login, links, owner }: SocialLinksProps) {
  const github: LinkItem = {
    link: "github",
    label: "GitHub",
    url: `https://github.com/${login}`,
    rel: "noreferrer",
    icon: <GithubLight aria-hidden className="size-4 dark:invert" />
  }
  const website: LinkItem = {
    link: "website",
    label: m.social_website(),
    url: links?.website,
    // Brand logos carry their own colour; the globe would otherwise sit muted next to them.
    icon: <Globe aria-hidden className="size-4 text-foreground" />
  }
  const items = [
    ...(owner ? [website, github] : [github, website]),
    {
      link: "x" as const,
      label: "X",
      url: links?.x,
      icon: (
        <>
          <X aria-hidden className="size-3.5 dark:hidden" />
          <XDark aria-hidden className="hidden size-3.5 dark:block" />
        </>
      )
    },
    {
      link: "linkedin" as const,
      label: "LinkedIn",
      url: links?.linkedin,
      icon: <Linkedin aria-hidden className="size-4" />
    }
  ].flatMap((item: LinkItem): ResolvedLinkItem[] => (item.url ? [{ ...item, url: item.url }] : []))

  // The profile folds the links into a menu headed by the owner's name; the duel page lists them bare.
  const track = (link: PlayerLink) =>
    trackEvent({ name: "player_link_clicked", login, link, placement: owner ? "profile" : "duel" })

  if (owner) return <SocialLinksMenu items={items} owner={owner} onOpen={track} />

  return (
    <ul className="flex items-center gap-1">
      {items.map(({ link, label, url, icon, rel = PLAYER_LINK_REL }) => (
        <li key={label}>
          <Tooltip>
            <TooltipTrigger
              render={
                <a
                  href={url}
                  target="_blank"
                  rel={rel}
                  onClick={() => track(link)}
                  aria-label={m.social_link({ name: label })}
                  className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
                />
              }
            >
              {icon}
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        </li>
      ))}
    </ul>
  )
}

/** The links in one "Links" button; the menu lists each address beside its icon, opening in a new tab. */
function SocialLinksMenu({
  items,
  owner,
  onOpen
}: {
  items: ResolvedLinkItem[]
  owner: string
  onOpen: (link: PlayerLink) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={m.profile_links_open({ name: owner, count: items.length })}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-popup-open:bg-accent data-popup-open:text-foreground"
      >
        <Link2 aria-hidden className="size-4" />
        <span>{m.profile_links()}</span>
        <ChevronDown aria-hidden className="size-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-60">
        <DropdownMenuGroup className="flex flex-col gap-0.5">
          <DropdownMenuLabel>{m.profile_links_heading({ name: owner })}</DropdownMenuLabel>
          {items.map(({ link, label, url, icon, rel = PLAYER_LINK_REL }) => (
            <DropdownMenuItem
              key={label}
              onClick={() => onOpen(link)}
              render={<a href={url} target="_blank" rel={rel} />}
              aria-label={m.social_link({ name: `${label}, ${shortUrl(url)}` })}
              className="cursor-pointer gap-3 py-2"
            >
              <span className="inline-flex size-4 items-center justify-center">{icon}</span>
              {/* The icon and address already say which account it is; the label stays in the accessible name. */}
              <span className="max-w-56 min-w-0 flex-1 truncate font-mono text-xs">
                {shortUrl(url)}
              </span>
              {/* Shown on the highlighted row only (hover or keyboard), so the list stays calm. */}
              <ExternalLink
                aria-hidden
                className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-data-highlighted/dropdown-menu-item:opacity-100"
              />
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
