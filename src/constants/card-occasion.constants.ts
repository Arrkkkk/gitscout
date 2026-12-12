import type { ComponentType, SVGProps } from "react"

import {
  Blocks,
  Cake,
  Flower2,
  Gamepad2,
  Ghost,
  PartyPopper,
  ShieldHalf,
  Star,
  Terminal
} from "lucide-react"

import type { CardOccasion } from "@/types/card-preview.types"
import { CREATOR_CARD_BY_ID } from "@/constants/creator-cards.constants"
import type { CreatorId } from "@/constants/creator-cards.constants"
import { TEAM_NAMES } from "@/constants/team.constants"
import type { Team } from "@/constants/team.constants"

import { creatorHonorWish } from "@/helpers/card/creator-card"

import { CREATOR_CHIP_ICONS } from "@/components/shared/icons/CreatorIcon"
import { CrescentStarIcon } from "@/components/shared/icons/CrescentStarIcon"
import * as m from "@/paraglide/messages.js"

/**
 * Icon and texts of each special card: the card label (`chip`), the greeting line in the card name (`wish`)
 * and the card name (`card`). Messages are kept as functions and written in the current language when read.
 */
/** On a team card the label is the club name and the card name is "<Club> card". */
const teamCard = (team: Team, wish: () => string) => ({
  icon: ShieldHalf,
  chip: () => TEAM_NAMES[team],
  wish,
  card: () => m.team_card({ team: TEAM_NAMES[team] })
})

const creatorCard = (id: CreatorId) => {
  const spec = CREATOR_CARD_BY_ID[id]
  return {
    icon: CREATOR_CHIP_ICONS[id],
    chip: () => spec.chip,
    wish: () => creatorHonorWish(id),
    card: () => m.hall_of_fame_card({ name: spec.name, work: spec.work })
  }
}

type OccasionMeta = {
  icon: ComponentType<SVGProps<SVGSVGElement>>
  chip: () => string
  wish: () => string
  card: () => string
}

export const CARD_OCCASIONS = {
  birthday: {
    icon: Cake,
    chip: m.birthday_chip,
    wish: m.birthday_heading,
    card: m.birthday_card
  },
  "womens-day": {
    icon: Flower2,
    chip: m.womens_day_chip,
    wish: m.womens_day_wish,
    card: m.special_womens_title
  },
  "programmers-day": {
    icon: Terminal,
    chip: m.programmers_day_chip,
    wish: m.programmers_day_wish,
    card: m.programmers_day_card
  },
  "republic-day": {
    icon: CrescentStarIcon,
    chip: m.republic_day_chip,
    wish: m.republic_day_wish,
    card: m.republic_day_card
  },
  halloween: {
    icon: Ghost,
    chip: m.halloween_chip,
    wish: m.halloween_wish,
    card: m.halloween_card
  },
  "new-year": {
    icon: PartyPopper,
    chip: m.new_year_chip,
    wish: m.new_year_wish,
    card: m.new_year_card
  },
  "github-star": {
    icon: Star,
    chip: m.github_star_chip,
    wish: m.github_star_wish,
    card: m.github_star_card
  },
  pixel: {
    icon: Gamepad2,
    chip: m.pixel_chip,
    wish: m.pixel_wish,
    card: m.pixel_card
  },
  lego: {
    icon: Blocks,
    chip: m.lego_chip,
    wish: m.lego_wish,
    card: m.lego_card
  },
  galatasaray: teamCard("galatasaray", m.team_wish_galatasaray),
  fenerbahce: teamCard("fenerbahce", m.team_wish_fenerbahce),
  besiktas: teamCard("besiktas", m.team_wish_besiktas),
  trabzonspor: teamCard("trabzonspor", m.team_wish_trabzonspor),
  arsenal: teamCard("arsenal", m.team_wish_arsenal),
  chelsea: teamCard("chelsea", m.team_wish_chelsea),
  liverpool: teamCard("liverpool", m.team_wish_liverpool),
  "manchester-city": teamCard("manchester-city", m.team_wish_manchester_city),
  "manchester-united": teamCard("manchester-united", m.team_wish_manchester_united),
  tottenham: teamCard("tottenham", m.team_wish_tottenham),
  "real-madrid": teamCard("real-madrid", m.team_wish_real_madrid),
  barcelona: teamCard("barcelona", m.team_wish_barcelona),
  "atletico-madrid": teamCard("atletico-madrid", m.team_wish_atletico_madrid),
  "bayern-munchen": teamCard("bayern-munchen", m.team_wish_bayern_munchen),
  "borussia-dortmund": teamCard("borussia-dortmund", m.team_wish_borussia_dortmund),
  inter: teamCard("inter", m.team_wish_inter),
  juventus: teamCard("juventus", m.team_wish_juventus),
  milan: teamCard("milan", m.team_wish_milan),
  napoli: teamCard("napoli", m.team_wish_napoli),
  "paris-saint-germain": teamCard("paris-saint-germain", m.team_wish_paris_saint_germain),
  bursaspor: teamCard("bursaspor", m.team_wish_bursaspor),
  goztepe: teamCard("goztepe", m.team_wish_goztepe),
  "athletic-club": teamCard("athletic-club", m.team_wish_athletic_club),
  sevilla: teamCard("sevilla", m.team_wish_sevilla),
  valencia: teamCard("valencia", m.team_wish_valencia),
  "bayer-leverkusen": teamCard("bayer-leverkusen", m.team_wish_bayer_leverkusen),
  roma: teamCard("roma", m.team_wish_roma),
  lazio: teamCard("lazio", m.team_wish_lazio),
  marseille: teamCard("marseille", m.team_wish_marseille),
  lyon: teamCard("lyon", m.team_wish_lyon),
  josevalim: creatorCard("josevalim"),
  torvalds: creatorCard("torvalds"),
  yyx990803: creatorCard("yyx990803"),
  "rich-harris": creatorCard("rich-harris"),
  gvanrossum: creatorCard("gvanrossum"),
  robpike: creatorCard("robpike"),
  tannerlinsley: creatorCard("tannerlinsley"),
  shadcn: creatorCard("shadcn"),
  taylorotwell: creatorCard("taylorotwell"),
  tiangolo: creatorCard("tiangolo"),
  bagder: creatorCard("bagder"),
  nzakas: creatorCard("nzakas"),
  adamwathan: creatorCard("adamwathan"),
  mitchellh: creatorCard("mitchellh"),
  mjackson: creatorCard("mjackson"),
  fchollet: creatorCard("fchollet"),
  antirez: creatorCard("antirez"),
  ryanflorence: creatorCard("ryanflorence"),
  evanw: creatorCard("evanw"),
  ahejlsberg: creatorCard("ahejlsberg"),
  ry: creatorCard("ry"),
  "jarred-sumner": creatorCard("jarred-sumner"),
  rauchg: creatorCard("rauchg"),
  brendaneich: creatorCard("brendaneich"),
  dhh: creatorCard("dhh"),
  tj: creatorCard("tj"),
  gaearon: creatorCard("gaearon"),
  matz: creatorCard("matz"),
  graydon: creatorCard("graydon"),
  lattner: creatorCard("lattner"),
  rlerdorf: creatorCard("rlerdorf"),
  jordwalke: creatorCard("jordwalke"),
  jeresig: creatorCard("jeresig"),
  andrewrk: creatorCard("andrewrk"),
  shykes: creatorCard("shykes"),
  vjeux: creatorCard("vjeux"),
  sokra: creatorCard("sokra"),
  antfu: creatorCard("antfu"),
  ggerganov: creatorCard("ggerganov"),
  bcherny: creatorCard("bcherny")
} as const satisfies Record<CardOccasion, OccasionMeta>
