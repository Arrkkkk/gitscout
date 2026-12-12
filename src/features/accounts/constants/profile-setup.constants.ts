/** The setup steps, in order. */
export const PROFILE_SETUP_STEPS = ["team", "place", "personal", "email", "done"] as const

export type ProfileSetupStep = (typeof PROFILE_SETUP_STEPS)[number]
