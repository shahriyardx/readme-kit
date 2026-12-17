import { type Layout, validLayout } from "./layouts";
import {
  type LogoMode,
  parseStack,
  type Technology,
  validStack,
} from "./stack";

const repoCatalog = [
  ["stars", "Star history", "Stars", 0],
  ["repository", "Repository card", "Repository", 1],
  ["contributions", "Contributions", "Activity", 2],
  ["milestone", "Star milestone", "Stars", 3],
  ["languages", "Languages", "Repository", 5],
  ["banner", "README banner", "README", 4],
  ["profile", "Owner profile", "Community", 1],
  ["city", "Contribution city", "Activity", 4],
  ["social", "Social preview", "Sharing", 0],
  ["contributors", "Contributor wall", "Community", 2],
  ["weekly-stars", "Weekly stars", "Stars", 5],
  ["release", "Release announcement", "Releases", 3],
  ["stats", "Repository stats", "Repository", 0],
  ["calendar", "Commit calendar", "Activity", 1],
  ["typing", "Animated typing", "README", 4],
  ["milestones", "Star timeline", "Stars", 2],
  ["commits", "Commit activity", "Activity", 0],
  ["pulls", "Issues & pull requests", "Community", 5],
  ["goal", "Next star target", "Stars", 1],
  ["skyline", "Commit skyline", "Activity", 3],
  ["stack", "Language breakdown", "Repository", 5],
  ["terminal", "Terminal banner", "README", 0],
  ["changelog", "Release timeline", "Releases", 4],
  ["days", "Commits by weekday", "Activity", 2],
  ["thanks", "Community thank you", "Community", 3],
  ["age", "Repository age", "Repository", 1],
  ["streak", "Commit streaks", "Activity", 0],
  ["momentum", "Star growth", "Stars", 4],
  ["snake", "Contribution snake", "Activity", 0],
  ["topics", "Project topics", "Repository", 5],
  ["version", "Latest version", "Releases", 1],
  ["recap", "Year in review", "Sharing", 3],
  ["team", "Recent commit authors", "Community", 2],
  ["code", "Code changes", "Activity", 0],
  ["quote", "Quote card", "Sharing", 2],
  ["history", "Recent commits", "Activity", 5],
  ["launch", "Project launch", "Sharing", 1],
  ["snippet", "Code snippet", "Sharing", 4],
  ["divider", "Section divider", "README", 3],
  ["branch", "Branches & tags", "Repository", 0],
  ["community", "Community stats", "Community", 1],
  ["license", "Project license", "Repository", 2],
  ["peak", "Best week for stars", "Stars", 3],
  ["markdown", "README header", "README", 5],
  ["footer", "README footer", "README", 4],
  ["velocity", "Star velocity", "Stars", 6],
  ["rhythm", "Commit wheel", "Activity", 8],
  ["consistency", "Weekly consistency", "Activity", 10],
  ["busiest", "Busiest week", "Activity", 9],
  ["balance", "Additions and deletions", "Activity", 7],
  ["cadence", "Release cadence", "Releases", 11],
  ["reach", "Project reach", "Community", 8],
  ["spectrum", "Language spectrum", "Repository", 10],
  ["ticket", "Repository ticket", "Sharing", 7],
  ["pulse", "Commit pulse", "Activity", 6],
  ["stars-badge", "Stars badge", "Badges", 0],
  ["forks-badge", "Forks badge", "Badges", 1],
  ["watchers-badge", "Watchers badge", "Badges", 4],
  ["issues-badge", "Open issues badge", "Badges", 2],
  ["pulls-badge", "Pull requests badge", "Badges", 5],
  ["language-badge", "Language badge", "Badges", 1],
  ["license-badge", "License badge", "Badges", 3],
  ["contributors-badge", "Contributors badge", "Badges", 0],
  ["version-badge", "Release badge", "Badges", 1],
  ["commits-badge", "Commits badge", "Badges", 4],
  ["branch-badge", "Default branch badge", "Badges", 2],
  ["tags-badge", "Tags badge", "Badges", 0],
  ["last-badge", "Last commit badge", "Badges", 5],
  ["used-badge", "Used by badge", "Badges", 3],
  ["custom-badge", "Custom badge", "Badges", 4],
] as const;
const userCatalog = [
  ["user-profile", "Profile card", "Profile", 0],
  ["user-stars", "Stars earned", "Projects", 8],
  ["user-calendar", "Contribution calendar", "Activity", 1],
  ["user-languages", "Top languages", "Projects", 2],
  ["user-tools", "Tech stack", "Projects", 5],
  ["user-30days", "Last 30 days", "Activity", 6],
  ["user-spotlight", "Repository spotlight", "Projects", 4],
  ["user-terminal", "Profile terminal", "Profile", 11],
  ["user-qr", "Profile QR code", "Profile", 9],
  ["user-streak", "Contribution streaks", "Activity", 3],
  ["user-projects", "Top repositories", "Projects", 5],
  ["user-banner", "Profile banner", "Profile", 4],
  ["user-city", "Contribution city", "Activity", 0],
  ["user-stats", "Public projects", "Projects", 1],
  ["user-weekdays", "Contributions by weekday", "Activity", 2],
  ["user-network", "Followers and following", "Profile", 4],
  ["user-months", "Monthly contributions", "Activity", 0],
  ["user-age", "GitHub anniversary", "Profile", 3],
  ["user-recap", "Activity summary", "Activity", 5],
  ["user-recent", "Recently pushed", "Projects", 1],
  ["user-pulse", "Weekly contributions", "Activity", 6],
  ["user-rhythm", "Contribution wheel", "Activity", 8],
  ["user-consistency", "Active weeks", "Activity", 11],
  ["user-busiest", "Most active day", "Activity", 9],
  ["user-split", "Weekdays vs weekends", "Activity", 7],
  ["user-skyline", "Contribution skyline", "Activity", 9],
  ["user-pass", "Developer pass", "Profile", 10],
  ["user-signature", "Profile quote", "Profile", 8],
  ["user-garden", "Contribution garden", "Activity", 10],
  ["user-focus", "Currently building", "Profile", 10],
  ["user-forks", "Forks earned", "Projects", 1],
  ["user-library", "Repository mix", "Projects", 7],
  ["user-impact", "Star distribution", "Projects", 8],
  ["user-podium", "Project podium", "Projects", 3],
  ["user-active-days", "Active days", "Activity", 9],
  ["user-best-week", "Best seven days", "Activity", 4],
  ["user-cumulative", "Contribution growth", "Activity", 0],
  ["user-pace", "Weekly pace", "Activity", 2],
  ["user-month-grid", "Monthly heatmap", "Activity", 6],
  ["user-followers-badge", "Followers badge", "Badges", 0],
  ["user-following-badge", "Following badge", "Badges", 1],
  ["user-repos-badge", "Public repos badge", "Badges", 2],
  ["user-gists-badge", "Public gists badge", "Badges", 4],
  ["user-stars-badge", "Stars earned badge", "Badges", 3],
  ["user-contributions-badge", "Contributions badge", "Badges", 0],
  ["user-joined-badge", "Joined badge", "Badges", 5],
] as const;
export const catalog = [...repoCatalog, ...userCatalog] as const;
export const userCard = (index: number) =>
  index >= repoCatalog.length && index < catalog.length;
export const slugs = catalog.map((c) => c[0]);
export const cards = catalog.map((c) => c[1]);
export const groups = catalog.map((c) => c[2]);
export const mix = catalog.map((c) => c[3]);
export const badge = (i: number) => groups[i] === "Badges";
export const editable: Record<string, [string, string]> = {
  social: ["Project name", "Tagline"],
  launch: ["Headline", "Tagline"],
  quote: ["Quote", "Attribution"],
  terminal: ["Command", "Output"],
  snippet: ["Code", "Filename"],
  divider: ["Section name", ""],
  markdown: ["Title", "Subtitle"],
  footer: ["Message", "Subtitle"],
  typing: ["Animated text", "Subtitle"],
  "custom-badge": ["Label", "Value"],
  banner: ["Title", "Subtitle"],
  repository: ["Title", ""],
  "user-signature": ["Quote", "Attribution"],
  "user-banner": ["Headline", "Tagline"],
  "user-focus": ["Project or activity", "Details"],
  "user-terminal": ["Command", "Output"],
};
export const themes = [
  "Signal",
  "Blueprint",
  "Paper",
  "Sunset",
  "Pixel",
  "Mono",
  "Aurora",
  "Print",
  "Orbit",
  "Alpine",
  "Bloom",
  "Terminal",
  "Espresso",
];

export const palettes = [
  ["#121414", "#f5f6f4", "#c1f974"],
  ["#1744be", "#f4f8ff", "#90e3ff"],
  ["#faf4df", "#341c13", "#f55729"],
  ["#251441", "#fff8ee", "#ffa889"],
  ["#120e30", "#fbf4ff", "#cda5ff"],
  ["#fdfdfd", "#141418", "#18181b"],
  ["#071e29", "#effffb", "#5ef6c5"],
  ["#ffebce", "#321c27", "#d33124"],
  ["#171336", "#f7f2ff", "#b9abff"],
  ["#e3f4fd", "#102d4e", "#175db6"],
  ["#ffebf1", "#481937", "#b72868"],
  ["#071412", "#d6ffdf", "#5df895"],
  ["#15120e", "#f4ede1", "#69c29a"],
];
// The dark style GitHub shows dark-mode readers in place of each light style.
const darkPartners: Record<string, string> = {
  Paper: "Espresso",
  Mono: "Signal",
  Print: "Sunset",
  Alpine: "Blueprint",
  Bloom: "Pixel",
};
/** Options for a card's dark-mode version, or null when its style is already dark. */
export function darkVariant(o: Options): Options | null {
  const partner = darkPartners[themes[o.theme]];
  // A custom accent was picked for a light background, so use the partner's own.
  return partner ? { ...o, theme: themes.indexOf(partner), accent: "" } : null;
}
export function defaultTheme(index: number, layout?: Layout) {
  return layout === "editorial" ? themes.indexOf("Espresso") : mix[index];
}
export type Details = {
  avatar?: string;
  portraits?: (string | null)[];
  created?: string;
  license?: string;
  branch?: string;
  topics?: string[];
  website?: string;
  issues?: number;
  pulls?: number;
  watchers?: number;
  commits?: number;
  branches?: number;
  tags?: number;
  contributors?: string[];
  contributorCount?: number;
  dependents?: number;
  releases?: { name: string; date: string }[];
  recent?: { hash: string; date: string; message: string; author: string }[];
  changes?: number[][];
  profile?: {
    name: string;
    followers: number;
    following: number;
    repos: number;
    bio: string;
    joined: string;
    type: string;
  };
};
export type Repository = Details & {
  name: string;
  description: string;
  stars: number;
  forks: number;
  languages: { name: string; percentage: number }[];
  activity: number[][];
  history: { date: string; value: number }[];
  updated: string;
};
export type Account = {
  kind: "user";
  name: string;
  displayName: string;
  bio: string;
  avatar?: string;
  joined?: string;
  updated: string;
  followers: number | string;
  following: number | string;
  repos: number;
  gists?: number;
  contributions?: { date: string; count: number }[];
  tools?: Technology[];
  projects?: {
    stars: number;
    forks: number;
    originals: number;
    languages: (Technology & { count: number })[];
    top: { name: string; stars: number }[];
    recent: { name: string; pushed: string }[];
  };
};
export type Source = Repository | Account;
export function isAccount(source: Source): source is Account {
  return "kind" in source && source.kind === "user";
}
export function parseUser(input: string) {
  const login = input
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, "")
    .replace(/\/$/, "");
  const name = login.replace(/^@/, "");
  return /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(name) &&
    !name.includes("--")
    ? name
    : null;
}
export const sizes = {
  landscape: { name: "Landscape", ratio: "15:8", width: 1200, height: 640 },
  wide: { name: "Full-width README", ratio: "3:1", width: 1800, height: 600 },
  pair: { name: "Two columns", ratio: "4:3", width: 1200, height: 900 },
  square: { name: "Square", ratio: "1:1", width: 1200, height: 1200 },
  social: { name: "Social preview", ratio: "2:1", width: 1280, height: 640 },
} as const;
export type Size = keyof typeof sizes;
// Logical units in the SVG viewBox. Old drafts and plain URLs inherit rounded corners.
export const maxRadius = (i: number) => (badge(i) ? 14 : 48);
export function cornerRadius(i: number, radius?: number) {
  if (radius === undefined || !Number.isFinite(radius))
    return badge(i) ? 5 : 18;
  return Math.max(0, Math.min(maxRadius(i), Math.round(radius)));
}
export function validIconBg(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (value === "accent" || value === "none" || /^[0-9a-f]{6}$/i.test(value))
  );
}
export type Options = {
  layout?: Layout;
  hideHeader?: boolean;
  stack?: string[];
  logoMode?: LogoMode;
  iconBg?: string;
  iconShape?: "circle" | "square";
  minimal?: boolean;
  radius?: number;
  theme: number;
  accent: string;
  size: Size;
  labels: boolean;
  title: string;
  subtitle: string;
};
export function defaults(theme: number): Options {
  return {
    theme,
    accent: "",
    size: "landscape",
    labels: true,
    title: "",
    subtitle: "",
  };
}
export function resetOptions(theme: number): Options {
  return {
    ...defaults(theme),
    layout: undefined,
    hideHeader: undefined,
    radius: undefined,
    stack: undefined,
    logoMode: undefined,
    iconBg: undefined,
    iconShape: undefined,
    minimal: undefined,
  };
}
export function parseRepo(input: string) {
  const full = input
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, "")
    .replace(/\/$/, "")
    .replace(/\.git$/i, "");
  return /^[a-z\d][a-z\d-]{0,38}\/(?!\.{1,2}$)[a-z\d_.-]{1,100}$/i.test(full)
    ? full
    : null;
}
export function fromQuery(q: URLSearchParams, index: number): Options {
  const theme = themes.findIndex(
    (t) => t.toLowerCase() === q.get("theme")?.toLowerCase(),
  );
  const accent = q.get("accent") || "";
  const size = q.get("size") || "landscape";
  const requested = q.get("layout");
  const layout = validLayout(slugs[index], requested) ? requested : undefined;
  const radius = q.get("radius") ?? "";
  const stack = slugs[index] === "user-tools";
  const selected = stack && parseStack(q.get("stack"));
  const logoMode = q.get("logos");
  const iconBg = q.get("iconBg"),
    iconShape = q.get("iconShape");
  return {
    ...(layout && layout !== "classic" ? { layout } : {}),
    ...(!badge(index) && q.get("header") === "off" ? { hideHeader: true } : {}),
    ...(selected ? { stack: selected } : {}),
    ...(stack &&
    (logoMode === "brand" || logoMode === "original" || logoMode === "mono")
      ? { logoMode }
      : {}),
    ...(stack && validIconBg(iconBg) ? { iconBg } : {}),
    ...(stack && (iconShape === "circle" || iconShape === "square")
      ? { iconShape }
      : {}),
    ...(stack && q.get("minimal") === "1" ? { minimal: true } : {}),
    ...(/^\d{1,3}$/.test(radius)
      ? { radius: cornerRadius(index, Number(radius)) }
      : {}),
    theme: theme < 0 ? defaultTheme(index, layout) : theme,
    accent: /^[0-9a-f]{6}$/i.test(accent) ? "#" + accent : "",
    size: Object.hasOwn(sizes, size) ? (size as Size) : "landscape",
    labels: q.get("labels") !== "off",
    title: (q.get("title") || "").slice(0, 70),
    subtitle: (q.get("subtitle") || "").slice(0, 42),
  };
}
export function imagePath(repo: string, index: number, o: Options) {
  const params = new URLSearchParams();
  if (o.layout !== "classic" && validLayout(slugs[index], o.layout))
    params.set("layout", o.layout);
  if (!badge(index) && o.hideHeader) params.set("header", "off");
  if (o.theme !== defaultTheme(index, o.layout))
    params.set("theme", themes[o.theme].toLowerCase());
  if (o.accent) params.set("accent", o.accent.slice(1));
  if (o.size !== "landscape") params.set("size", o.size);
  if (o.radius !== undefined)
    params.set("radius", String(cornerRadius(index, o.radius)));
  if (slugs[index] === "user-tools") {
    if (validStack(o.stack)) params.set("stack", o.stack.join(","));
    if (o.logoMode) params.set("logos", o.logoMode);
    if (validIconBg(o.iconBg)) params.set("iconBg", o.iconBg);
    if (o.iconShape) params.set("iconShape", o.iconShape);
    if (o.minimal) params.set("minimal", "1");
  }
  if (!o.labels) params.set("labels", "off");
  if (o.title) params.set("title", o.title);
  if (o.subtitle) params.set("subtitle", o.subtitle);
  return (
    (userCard(index) ? "/user/" : "/image/") +
    repo +
    "/" +
    slugs[index].replace(/^user-/, "") +
    ".svg" +
    (params.size ? "?" + params : "")
  );
}
export function displayTitle(r: Repository) {
  return r.name.toLowerCase() === "shadcn-ui/ui"
    ? "Build your own component library."
    : r.description || r.name.split("/")[1];
}
export function banner(r: Repository) {
  const short = r.name.toLowerCase() === "shadcn-ui/ui";
  return {
    title: short ? "shadcn/ui" : r.name.split("/")[1],
    subtitle: short ? "> npm install" : "> " + r.name.split("/")[0] + " /",
  };
}
export function available(r: Source, i: number) {
  const slug = slugs[i];
  if (!slug || isAccount(r) !== userCard(i)) return false;
  if (isAccount(r)) {
    if (slug === "user-age" || slug === "user-joined-badge") return !!r.joined;
    if (slug === "user-gists-badge") return r.gists != null;
    if (slug === "user-city") return (r.contributions?.length || 0) >= 182;
    if (slug === "user-30days") return (r.contributions?.length ?? 0) >= 30;
    if (slug === "user-best-week") return (r.contributions?.length ?? 0) >= 7;
    if (slug === "user-pace") return (r.contributions?.length ?? 0) >= 112;
    if (slug === "user-month-grid") return (r.contributions?.length ?? 0) >= 28;
    if (groups[i] === "Activity" || slug === "user-contributions-badge")
      return !!r.contributions?.length;
    if (slug === "user-languages") return !!r.projects?.languages.length;
    if (
      slug === "user-spotlight" ||
      slug === "user-impact" ||
      slug === "user-podium" ||
      slug === "user-projects"
    )
      return !!r.projects?.top.length;
    if (slug === "user-recent") return !!r.projects?.recent.length;
    if (
      slug === "user-library" ||
      slug === "user-forks" ||
      slug === "user-stats" ||
      slug === "user-stars" ||
      slug === "user-stars-badge"
    )
      return !!r.projects;
    return true;
  }
  if (slug === "reach") return r.dependents != null;
  if (slug === "cadence")
    return !!r.releases?.some((d) => Number.isFinite(Date.parse(d.date)));
  if (slug === "spectrum") return r.languages.some((l) => l.percentage > 0);
  if (slug === "balance") return !!r.changes?.length;
  if (slug === "velocity") return !!r.history.length;
  if (slug === "milestone") return r.stars > 0;
  if (["milestones", "weekly-stars", "momentum", "peak"].includes(slug))
    return !!r.history.length && r.stars > 0;
  if (
    [
      "pulse",
      "consistency",
      "busiest",
      "rhythm",
      "commits",
      "days",
      "calendar",
      "streak",
      "snake",
      "skyline",
      "city",
      "recap",
    ].includes(slug)
  )
    return !!r.activity.length;
  if (["release", "changelog", "version", "version-badge"].includes(slug))
    return !!r.releases?.length;
  if (["stack", "language-badge"].includes(slug)) return r.languages.length > 0;
  if (["license", "license-badge"].includes(slug)) return !!r.license;
  if (["history", "team", "last-badge"].includes(slug))
    return !!r.recent?.length;
  if (slug === "pulls") return r.issues != null && r.pulls != null;
  if (slug === "issues-badge") return r.issues != null;
  if (slug === "pulls-badge") return r.pulls != null;
  if (slug === "profile") return !!r.profile;
  if (slug === "code") return !!r.changes?.length;
  if (slug === "contributors") return !!r.contributors?.length;
  if (slug === "age") return !!r.created;
  if (slug === "branch") return r.branches != null && r.tags != null;
  if (slug === "topics") return !!r.topics?.length;
  if (slug === "tags-badge") return r.tags != null;
  if (slug === "watchers-badge") return r.watchers != null;
  if (slug === "used-badge") return r.dependents != null;
  if (slug === "branch-badge") return !!r.branch;
  if (slug === "commits-badge") return r.commits != null;
  if (slug === "contributors-badge" || slug === "community")
    return r.contributorCount != null;
  return true;
}
