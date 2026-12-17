import type { ReactNode } from "react"

import { BookMarked, BookOpen, Menu, Package, Pencil, Star, Table2 } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"

import { GithubMark } from "@/components/shared/GithubMark"
import * as m from "@/paraglide/messages.js"

/**
 * GitHub's profile tabs, Overview selected. Counts are left out on purpose. The later tabs appear as the
 * mock gets wider, the way GitHub drops them on narrow screens.
 */
const TABS: { Icon: LucideIcon; label: () => string; className?: string }[] = [
  { Icon: BookOpen, label: m.github_mock_tab_overview },
  { Icon: BookMarked, label: m.github_mock_tab_repositories },
  { Icon: Table2, label: m.github_mock_tab_projects, className: "hidden @2xs:flex" },
  { Icon: Package, label: m.github_mock_tab_packages, className: "hidden @sm:flex" },
  { Icon: Star, label: m.github_mock_tab_stars, className: "hidden @md:flex" }
]

/** The role line under the name, in English like the rest of a GitHub profile: "Frontend Developer". */
function roleLine(position: ListPlayer["position"]) {
  return position === "Game Dev" ? "Game Developer" : `${position} Developer`
}

type GithubProfileMockProps = {
  player: ListPlayer
  /** What sits inside the README box. */
  children: ReactNode
  /** Classes for the README box's body, such as a minimum height. */
  readmeClassName?: string
  /** A control for the README box's header, such as the language picker. */
  headerAction?: ReactNode
  /**
   * Only the README box on narrow widths, the whole profile once there is room; the profile around it is faded
   * so the badge stays what the eye lands on.
   */
  adaptive?: boolean
  className?: string
}

/**
 * A GitHub profile page in miniature: the top bar with the login, the profile tabs, the avatar column and the
 * README box holding `children`, its path and edit pencil drawn inside the box as on GitHub. Drawn rather than a
 * screenshot, so it follows the theme and shows the person's real card. Decorative: the caller's `figcaption`
 * describes it.
 */
export function GithubProfileMock({
  player,
  children,
  readmeClassName,
  headerAction,
  adaptive = false,
  className
}: GithubProfileMockProps) {
  const { login } = player
  // The page around the README: always shown and at full strength, or faded and only where it fits.
  const chrome = adaptive ? "hidden opacity-50 @xl:flex" : "flex"

  return (
    <div className={cn("@container", className)}>
      <div
        className={cn(
          "flex flex-col overflow-hidden",
          adaptive
            ? "@xl:rounded-lg @xl:border @xl:bg-background"
            : "rounded-lg border bg-background"
        )}
      >
        <div aria-hidden className={cn("items-center gap-2.5 px-3 pt-3 pb-1", chrome)}>
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border">
            <Menu className="size-3.5 text-muted-foreground" />
          </span>
          <GithubMark className="size-6" />
          <span className="truncate text-sm font-semibold">{login}</span>
        </div>
        <div
          aria-hidden
          className={cn("gap-1 overflow-hidden border-b px-2 whitespace-nowrap", chrome)}
        >
          {TABS.map(({ Icon, label, className: tabClassName }, index) => (
            <span
              key={label()}
              className={cn(
                "flex shrink-0 items-center gap-1.5 border-b-2 border-transparent px-1.5 pt-2 pb-1.5 text-xs",
                index === 0 ? "border-github-tab font-semibold" : "text-muted-foreground",
                tabClassName
              )}
            >
              <Icon className="size-3.5 shrink-0" />
              {label()}
            </span>
          ))}
        </div>

        <div className={cn("flex flex-1 gap-4", adaptive ? "@xl:p-4" : "p-3 @md:p-4")}>
          <div
            aria-hidden
            className={cn(
              "hidden w-28 shrink-0 flex-col gap-2",
              adaptive ? "opacity-50 @xl:flex" : "@md:flex"
            )}
          >
            <img
              src={player.avatarUrl}
              alt=""
              width={112}
              height={112}
              loading="lazy"
              className="size-28 rounded-full border bg-muted object-cover"
            />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold">{player.name}</span>
              <span className="truncate font-mono text-xs text-muted-foreground">{login}</span>
              <span className="mt-1 truncate text-xs">{roleLine(player.position)}</span>
            </div>
            <span className="h-6 rounded-md border bg-muted/50" />
            <span className="h-2 w-4/5 rounded-full bg-muted" />
            <span className="h-2 w-3/5 rounded-full bg-muted" />
          </div>
          {/* GitHub's profile README box: the path inside the box, no header bar, the edit pencil on the right. */}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-md border bg-background">
            <div className="flex items-center justify-between gap-3 px-3 pt-3 @md:px-4">
              <span aria-hidden className="truncate font-mono text-xs">
                <span className="text-muted-foreground">{login}/</span>README
                <span className="text-muted-foreground">.md</span>
              </span>
              <div className="flex shrink-0 items-center gap-3">
                {headerAction}
                <Pencil aria-hidden className="size-3.5 text-muted-foreground" />
              </div>
            </div>
            <div className={cn("flex flex-col gap-3 p-3 @md:p-4", readmeClassName)}>{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
