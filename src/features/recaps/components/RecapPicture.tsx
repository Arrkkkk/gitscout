import type { SeasonReport } from "@/types/season.types"
import type { RecapStyle, RecapTheme } from "@/constants/recap-theme.constants"

import type { SeasonStorySlide } from "@/helpers/season/season-story"

import { RecapBentoStill } from "@/features/recaps/components/RecapBentoStill"
import { RecapCardStill } from "@/features/recaps/components/RecapCardStill"
import { RecapPosterStill } from "@/features/recaps/components/RecapPosterStill"
import { RecapTerminalStill } from "@/features/recaps/components/RecapTerminalStill"

type RecapPictureProps = {
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
  variant: RecapStyle
  theme: RecapTheme
}

/** One of the recap's four upright pictures, drawn at the story's 540×960 in the colour chosen for it. */
export function RecapPicture({ report, slides, variant, theme }: RecapPictureProps) {
  switch (variant) {
    case "bento":
      return <RecapBentoStill report={report} slides={slides} theme={theme} />
    case "showcase":
      return <RecapCardStill report={report} slides={slides} theme={theme} />
    case "terminal":
      return <RecapTerminalStill report={report} slides={slides} theme={theme} />
    case "poster":
      return <RecapPosterStill report={report} slides={slides} theme={theme} />
  }
}
