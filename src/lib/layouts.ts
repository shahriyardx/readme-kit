// A layout changes the composition. Themes, dimensions and colors are independent.
export const layoutNames = {
  classic: "Classic",
  editorial: "Editorial",
  split: "Split",
  byline: "Byline",
  columns: "Columns",
  steps: "Steps",
  pins: "Pins",
  matrix: "Dot matrix",
  spark: "Sparkline",
  wave: "Waveform",
  ribbon: "Ribbon",
  medal: "Medal",
  counter: "Counter",
  poster: "Poster",
  orbit: "Orbit",
  ticket: "Ticket",
  ledger: "Ledger",
  tiles: "Tiles",
  bars: "Bars",
  circles: "Circles",
  diamonds: "Diamonds",
  outline: "Outline",
  dot: "Dot",
  flag: "Flag",
  reverse: "Reverse",
} as const;
export type Layout = keyof typeof layoutNames;
const charts = [
  "columns",
  "steps",
  "pins",
  "matrix",
  "spark",
  "wave",
  "ribbon",
] as const;
const metrics = ["medal", "counter", "poster", "orbit", "ticket"] as const;
const comparisons = ["ledger", "tiles", "bars"] as const;
const calendars = ["circles", "diamonds"] as const;
const groups: [readonly Layout[], string[]][] = [
  [
    charts,
    [
      "stars",
      "weekly-stars",
      "velocity",
      "pulse",
      "commits",
      "skyline",
      "user-pulse",
      "user-skyline",
      "user-30days",
      "user-best-week",
      "user-pace",
      "user-cumulative",
      "user-months",
      "user-weekdays",
      "days",
    ],
  ],
  [
    metrics,
    [
      "milestone",
      "peak",
      "goal",
      "age",
      "reach",
      "version",
      "release",
      "license",
      "user-stars",
      "user-forks",
      "user-network",
      "user-age",
      "user-spotlight",
      "user-active-days",
      "user-busiest",
    ],
  ],
  [
    comparisons,
    [
      "stats",
      "languages",
      "stack",
      "spectrum",
      "momentum",
      "pulls",
      "branch",
      "community",
      "recap",
      "balance",
      "user-languages",
      "user-projects",
      "user-stats",
      "user-recap",
      "user-streak",
      "user-library",
      "user-split",
      "user-podium",
    ],
  ],
  [["editorial"], ["repository", "user-profile"]],
  [calendars, ["calendar", "contributions", "user-calendar"]],
];

export function layoutsFor(slug: string): Layout[] {
  if (slug.endsWith("-badge"))
    return ["classic", "dot", "outline", "flag", "reverse"];
  const variants = groups.find(([, slugs]) => slugs.includes(slug))?.[0] ?? [];
  return ["classic", ...variants, "split", "byline"];
}
export function validLayout(slug: string, value: unknown): value is Layout {
  return (
    typeof value === "string" && layoutsFor(slug).includes(value as Layout)
  );
}
