/** The scenes of the landing, and the color of the room in each one. */
export type Tone = "ink" | "bone" | "orange";

export const TONE = {
  hero: "ink",
  listen: "orange",
  plan: "bone",
  dates: "ink",
  shop: "bone",
  phone: "orange",
  gears: "ink",
  lens: "bone",
  cases: "ink",
  key: "orange",
  team: "bone",
  voices: "ink",
  faq: "bone",
  contact: "ink",
  sent: "ink",
  footer: "ink",
} as const satisfies Record<string, Tone>;

export type SceneId = keyof typeof TONE;
