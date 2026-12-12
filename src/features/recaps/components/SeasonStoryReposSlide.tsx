import type { SeasonStorySlide as Slide } from "@/helpers/season/season-story"

import { SeasonStoryEyebrow as Eyebrow } from "@/features/recaps/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/recaps/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/recaps/components/SeasonStoryScreen"
import { step } from "@/features/recaps/helpers/season-story-step"
import * as m from "@/paraglide/messages.js"

/** Shrinks a long repo name so it stays on one line in the card, down to a size that still reads. */
const leadSize = (name: string) => Math.max(6, Math.min(10, Math.floor(130 / name.length)))

type SeasonStoryReposSlideProps = {
  slide: Extract<Slide, { kind: "repos" }>
  own: boolean
}

/**
 * The repos worked on most, right after the languages: the first in a tilted card like the main language,
 * the rest as a ranked list under it.
 */
export function SeasonStoryReposSlide({ slide, own }: SeasonStoryReposSlideProps) {
  const [first, ...rest] = slide.repos
  // One group under the label, centred in the space left: without a share or a bar the first repo is a
  // smaller card than the main language's, so it would sit too high in the words band.
  return (
    <Screen wide={false}>
      <Part kind="lead" alone>
        <Eyebrow index={0}>
          {own ? m.season_story_repos_eyebrow_own() : m.season_story_repos_eyebrow_other()}
        </Eyebrow>
        <div data-enter="none" className="my-auto flex flex-col gap-8 pb-[8cqh]">
          {first ? (
            <div
              style={step(1)}
              data-enter="pop"
              className="season-story-lead-card flex items-start justify-between gap-3 rounded-3xl p-5"
            >
              <span
                style={{ fontSize: `min(${leadSize(first)}cqw, 4rem)` }}
                className="season-share-headline min-w-0 [overflow-wrap:anywhere]"
              >
                {first}
              </span>
              <span className="mt-1 shrink-0 rounded-full border border-current px-2.5 py-0.5 font-mono text-sm font-semibold text-(--ink-soft)">
                #1
              </span>
            </div>
          ) : null}
          <ol data-enter="none" className="flex flex-col gap-5">
            {rest.map((repo, offset) => (
              <li
                key={repo}
                style={step(offset + 3)}
                data-enter="left"
                className="flex items-baseline gap-4"
              >
                <span className="w-10 shrink-0 font-mono text-lg font-semibold text-(--ink-soft)">
                  #{offset + 2}
                </span>
                <span className="season-share-headline min-w-0 truncate text-[clamp(1.5rem,7cqw,2.5rem)]">
                  {repo}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </Part>
    </Screen>
  )
}
