import { getRouteApi, Link } from "@tanstack/react-router"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { cn } from "cn"

import type { Top } from "@/types/player.types"

import { serializeCountry, serializeLanguage } from "@/helpers/leaderboard/filter-params"
import {
  topFullTable,
  topIntro,
  topLockedLead,
  topName,
  topTitle
} from "@/helpers/leaderboard/top-text"
import { getLangParam } from "@/helpers/localized-url"
import { sameLogin } from "@/helpers/same-login"

import { useViewer } from "@/hooks/use-viewer"

import { TopIcon } from "@/components/shared/icons/TopIcon"
import { PageHeader } from "@/components/shared/PageHeader"
import { MiniPlayerCard } from "@/components/shared/player/MiniPlayerCard"
import { PlayerCardMedium } from "@/components/shared/player/PlayerCardMedium"
import { buttonVariants } from "@/components/ui/button"
import { InviteButton } from "@/features/leaderboard/components/InviteButton"
import { TopProgressBar } from "@/features/leaderboard/components/TopProgressBar"
import { useTop } from "@/features/leaderboard/hooks/use-top"
import * as m from "@/paraglide/messages.js"

const routeApi = getRouteApi("/{-$lang}/top/$country")

/**
 * Cards shown big at the top; the rest are small cards with their rank. Four, so the other 96 of a full
 * top 100 fill every row at three, four, six and eight per row.
 */
const PODIUM_SIZE = 4

/** One country's or language's page: its top 100 once it has enough developers, otherwise how close it is and an invite. */
export function TopPage() {
  const { country: slug } = routeApi.useParams()
  const { data } = useTop(slug)
  const lang = getLangParam()

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pt-2 pb-20 outline-none sm:px-6"
    >
      <Link
        to="/{-$lang}/top"
        params={{ lang }}
        className={buttonVariants({ variant: "ghost", size: "sm", className: "-ms-2 w-fit ps-2" })}
      >
        <ArrowLeft aria-hidden />
        {m.top_back()}
      </Link>
      <div className="flex flex-col gap-10">
        <PageHeader
          align={data.unlocked ? "center" : "start"}
          eyebrow={
            <span className="inline-flex items-center gap-2">
              <TopIcon subject={data} flagClassName="h-3.5" />
              {topName(data)}
            </span>
          }
          title={topTitle(data)}
        >
          {data.unlocked ? <TopIntro data={data} /> : null}
        </PageHeader>
        {data.unlocked ? <UnlockedTop data={data} /> : <LockedTop data={data} />}
      </div>
    </main>
  )
}

function TopIntro({ data }: { data: Top }) {
  return (
    <p className="max-w-2xl font-mono text-balance text-muted-foreground">
      {topIntro(data)}{" "}
      {data.topPosition ? m.top_country_intro_role({ role: data.topPosition }) : null}
    </p>
  )
}

function UnlockedTop({ data }: { data: Top }) {
  const lang = getLangParam()
  const { data: viewer } = useViewer()
  // The podium already shows the top four big, so only cards from #5 on are marked.
  const isViewer = (login: string) => sameLogin(viewer?.login, login)
  const podium = data.players.slice(0, PODIUM_SIZE)
  const rest = data.players.slice(PODIUM_SIZE)

  return (
    <>
      <ol
        className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        aria-label={m.top_podium({ count: PODIUM_SIZE })}
      >
        {podium.map((player) => (
          <li key={player.login} className="flex flex-col items-center gap-2">
            <span className="font-mono text-sm font-bold text-muted-foreground">
              #{player.rank}
            </span>
            <Link
              to="/{-$lang}/u/$username"
              params={{ lang, username: player.login }}
              aria-label={m.duel_open_card({ name: player.name })}
              className="card-lift block w-full max-w-64 rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <PlayerCardMedium player={player} />
            </Link>
          </li>
        ))}
      </ol>

      {rest.length > 0 ? (
        <ol
          start={PODIUM_SIZE + 1}
          className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8"
        >
          {rest.map((player) => {
            const mine = isViewer(player.login)
            return (
              <li
                key={player.login}
                aria-current={mine ? "true" : undefined}
                className="flex flex-col gap-1.5"
              >
                <span
                  className={cn(
                    "text-center font-mono text-xs font-bold tabular-nums",
                    mine ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  #{player.rank}
                </span>
                <div
                  className={cn(
                    "rounded-xl",
                    mine && "ring-2 ring-primary ring-offset-2 ring-offset-background"
                  )}
                >
                  <MiniPlayerCard player={player} showFlag={data.kind === "language"} />
                </div>
              </li>
            )
          })}
        </ol>
      ) : null}

      <Link
        to="/{-$lang}/leaderboard"
        params={{ lang }}
        search={
          data.kind === "country"
            ? { country: serializeCountry(data.country) }
            : { language: serializeLanguage(data.language) }
        }
        className={buttonVariants({ variant: "outline", className: "self-center" })}
      >
        {topFullTable(data)}
        <ArrowRight aria-hidden />
      </Link>
    </>
  )
}

function LockedTop({ data }: { data: Top }) {
  const lang = getLangParam()
  const name = topName(data)
  const missing = Math.max(0, data.min - data.total)

  return (
    <>
      <section className="surface flex max-w-2xl flex-col gap-4 p-5">
        <p className="text-pretty">{topLockedLead(data)}</p>
        <TopProgressBar total={data.total} min={data.min} />
        <p className="text-sm font-medium">{m.top_missing({ missing, name })}</p>
        <div className="flex flex-wrap gap-2">
          <InviteButton name={name} slug={data.slug} variant="default" />
          <Link
            to="/{-$lang}"
            params={{ lang }}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {m.top_make_card()}
          </Link>
        </div>
      </section>

      {data.players.length > 0 ? (
        <section className="flex flex-col gap-4" aria-labelledby="members-heading">
          <h2 id="members-heading" className="text-xl font-semibold">
            {m.top_locked_members()}
          </h2>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-8">
            {data.players.map((player) => (
              <li key={player.login}>
                <MiniPlayerCard player={player} showFlag={data.kind === "language"} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  )
}
