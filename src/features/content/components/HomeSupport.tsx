import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import { THANKS_SUPPORTERS } from "@/constants/thanks.constants"

import { trackEvent } from "@/lib/analytics"
import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { BuyMeACoffeeButton } from "@/components/shared/BuyMeACoffeeButton"
import * as m from "@/paraglide/messages.js"

/**
 * The home page's closing ask: why support matters, the coffee button and the public supporters, who
 * come from the same hand-kept list as the thanks page.
 */
export function HomeSupport() {
  const [first] = THANKS_SUPPORTERS

  return (
    <section
      className="surface flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
      aria-labelledby="home-support-heading"
    >
      <div className="flex max-w-xl flex-col gap-2">
        <h2 id="home-support-heading" className="text-xl font-semibold">
          {m.home_support_title()}
        </h2>
        <p className="text-balance text-muted-foreground">{m.home_support_lead()}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3">
          <BuyMeACoffeeButton placement="home" />
          <Link
            to="/{-$lang}/thanks"
            params={{ lang: getLangParam() }}
            onClick={() => trackEvent({ name: "cta_clicked", placement: "home_thanks" })}
            className="inline-flex items-center gap-1 rounded-sm text-sm font-medium underline underline-offset-4 outline-none hover:no-underline focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            {m.home_support_thanks()}
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </div>
      </div>

      {first ? (
        <div className="flex flex-col gap-3 sm:items-end">
          <span className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
            {THANKS_SUPPORTERS.length === 1
              ? m.home_support_first()
              : m.home_support_supporters({ count: THANKS_SUPPORTERS.length })}
          </span>
          <ul className="flex -space-x-2">
            {THANKS_SUPPORTERS.map((person) => (
              <li key={person.login}>
                <Link
                  to="/{-$lang}/u/$username"
                  params={{ lang: getLangParam(), username: person.login.toLowerCase() }}
                  onClick={() => trackEvent({ name: "cta_clicked", placement: "home_supporter" })}
                  className="block rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  <img
                    src={avatarSrc(
                      `https://avatars.githubusercontent.com/u/${person.githubId}?v=4`,
                      48
                    )}
                    alt={person.name}
                    width={48}
                    height={48}
                    loading="lazy"
                    className="size-12 rounded-full border-2 border-background bg-muted"
                  />
                </Link>
              </li>
            ))}
          </ul>
          {THANKS_SUPPORTERS.length === 1 ? (
            <span className="text-sm font-medium">{first.name}</span>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
