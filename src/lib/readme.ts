import { needsStar } from "./access";
import { validLayout } from "./layouts";
import {
  available,
  badge,
  cards,
  darkVariant,
  defaults,
  fromQuery,
  groups,
  isAccount,
  maxRadius,
  mix,
  type Options,
  type Source,
  sizes,
  slugs,
  themes,
  validIconBg,
} from "./model";
import {
  escapeMarkdown,
  type ProfileSection,
  profileSection,
  type SectionType,
  sectionMarkdown,
  validProfileSection,
} from "./readme-sections";
import { validStack } from "./stack";
export type Graphic = { slug: (typeof slugs)[number]; options: Options };
export type Section =
  | ProfileSection
  | ({ id: string } & (
      | { kind: "text"; text: string }
      | { kind: "divider" }
      | { kind: "cards"; items: Graphic[] }
    ));
// Both pickers show the full source catalog, with usable cards first.
export function availableCards(
  source: Source,
  locked: (index: number) => boolean,
  query: string,
  pairing = false,
) {
  const words = query.trim().toLowerCase().split(/\s+/);
  const open: number[] = [],
    restricted: number[] = [];
  cards.forEach((name, index) => {
    if (!available(source, index) || (pairing && badge(index))) return;
    const terms = (name + " " + groups[index]).toLowerCase();
    if (words.every((word) => terms.includes(word)))
      (locked(index) ? restricted : open).push(index);
  });
  return [...open, ...restricted];
}

export const graphic = (
  index: number,
  options: Options = defaults(mix[index]),
): Graphic => ({ slug: slugs[index], options });
type CardSlug = (typeof slugs)[number];
type Part =
  | "intro"
  | "heading"
  | SectionType
  | { text: string }
  | { cards: CardSlug[]; theme?: string };
const row = (...cards: CardSlug[]): Part => ({ cards });
const styled = (theme: string, ...cards: CardSlug[]): Part => ({
  theme,
  cards,
});
type Starter = { name: string; description: string; parts: Part[] };
const blank: Starter = {
  name: "Blank",
  description: "Start with an empty README",
  parts: [],
};
export function templates(source: Source): Starter[] {
  const url = "https://github.com/" + source.name;
  if (isAccount(source))
    return [
      {
        name: "Overview",
        description: "Introduction, languages and activity",
        parts: [
          "intro",
          row("user-profile", "user-languages"),
          row("user-calendar"),
          "featured",
        ],
      },
      {
        name: "Activity",
        description: "Contributions, projects and stars",
        parts: [
          "intro",
          styled("Blueprint", "user-calendar"),
          row("user-profile", "user-stars"),
          "featured",
        ],
      },
      {
        name: "Compact",
        description: "A short introduction with inline badges",
        parts: ["intro", row("user-followers-badge", "user-repos-badge")],
      },
      {
        name: "Portfolio",
        description: "A personal banner, skills and selected projects",
        parts: [
          styled("Orbit", "user-banner"),
          "about",
          "stack",
          "featured",
          "social",
        ],
      },
      {
        name: "Community",
        description: "Your network, contributions and social links",
        parts: [
          "heading",
          styled("Bloom", "user-profile"),
          "social",
          styled("Bloom", "user-calendar"),
          { text: "[People I follow](" + url + "?tab=following)" },
        ],
      },
      {
        name: "Developer bio",
        description: "About Me, Tech Stack, Social Links and Featured Projects",
        parts: [
          "heading",
          row("user-repos-badge", "user-followers-badge"),
          "about",
          "stack",
          "social",
          "featured",
        ],
      },
      {
        name: "Open source",
        description: "Stars earned, favorite projects and contributions",
        parts: [
          "intro",
          styled("Signal", "user-stars", "user-languages"),
          "featured",
          styled("Signal", "user-calendar"),
          "social",
        ],
      },
      {
        name: "Terminal",
        description: "A dark, code-inspired introduction and toolkit",
        parts: [
          styled("Terminal", "user-banner"),
          "stack",
          styled("Terminal", "user-calendar"),
          "featured",
          "social",
        ],
      },
      {
        name: "Project showcase",
        description: "Put your top repositories first",
        parts: [
          "heading",
          "featured",
          styled("Alpine", "user-stars"),
          "stack",
          "social",
        ],
      },
      {
        name: "Business card",
        description: "A clean identity card and contact links",
        parts: [styled("Mono", "user-profile"), "social"],
      },
      {
        name: "Language focus",
        description: "Languages, tools and the projects using them",
        parts: [
          "heading",
          styled("Paper", "user-languages"),
          "stack",
          "featured",
          row("user-repos-badge"),
        ],
      },
      {
        name: "Sunset",
        description: "A warm banner and a full contribution calendar",
        parts: [
          styled("Sunset", "user-banner"),
          "about",
          styled("Sunset", "user-calendar"),
          "social",
        ],
      },
      {
        name: "Pixel builder",
        description: "Retro profile, repository badges and project links",
        parts: [
          styled("Pixel", "user-profile"),
          styled("Pixel", "user-followers-badge", "user-repos-badge"),
          "featured",
          "stack",
        ],
      },
      {
        name: "Résumé",
        description: "A minimal bio, technical skills and selected work",
        parts: [
          "heading",
          "social",
          "about",
          "stack",
          "featured",
          styled("Mono", "user-languages", "user-stars"),
          styled("Mono", "user-repos-badge"),
        ],
      },
      blank,
    ];
  return [
    {
      name: "Overview",
      description: "Introduction, languages and activity",
      parts: ["intro", row("stats", "languages"), row("stars")],
    },
    {
      name: "Activity",
      description: "Contributions, commits and recent changes",
      parts: ["intro", row("contributions"), row("commits", "history")],
    },
    {
      name: "Compact",
      description: "A short introduction with inline badges",
      parts: ["intro", row("stars-badge", "forks-badge", "license-badge")],
    },
    {
      name: "Quickstart",
      description: "Badges, clone instructions and project links",
      parts: [
        "intro",
        row("stars-badge", "license-badge"),
        {
          text:
            "## Getting started\n\nClone the repository and open its directory.\n\n```sh\ngit clone " +
            url +
            ".git\ncd " +
            source.name.split("/")[1] +
            "\n```",
        },
        row("languages"),
        {
          text:
            "## Resources\n\n[Releases](" +
            url +
            "/releases) · [Pull requests](" +
            url +
            "/pulls)",
        },
      ],
    },
    {
      name: "Community",
      description: "Contributors, recent commits and pull requests",
      parts: [
        "intro",
        row("contributors"),
        { text: "## Project activity" },
        row("history", "pulls"),
        {
          text:
            "[Meet the contributors](" +
            url +
            "/graphs/contributors) · [Browse pull requests](" +
            url +
            "/pulls)",
        },
      ],
    },
    {
      name: "Launch",
      description: "Project banner, badges and tools",
      parts: [
        styled("Sunset", "banner"),
        "intro",
        row("stars-badge", "forks-badge"),
        "stack",
        styled("Sunset", "stars"),
      ],
    },
    {
      name: "Maintainer",
      description: "Project health and contribution links",
      parts: [
        styled("Alpine", "repository"),
        row("pulls", "commits"),
        row("contributors"),
        {
          text:
            "[Open issues](" +
            url +
            "/issues) · [Review pull requests](" +
            url +
            "/pulls)",
        },
      ],
    },
    {
      name: "Engineering",
      description: "Tech stack, repository stats and recent commits",
      parts: [
        "intro",
        styled("Terminal", "stats"),
        "stack",
        styled("Terminal", "history", "languages"),
      ],
    },
    blank,
  ];
}
export function starter(source: Source, template: number): Section[] {
  const user = isAccount(source);
  const title =
    "# " +
    escapeMarkdown(user ? source.displayName || source.name : source.name);
  const intro =
    title +
    "\n\n" +
    escapeMarkdown((user ? source.bio : source.description) || "");
  const result: Section[] = [];
  const id = () => "initial-" + result.length;
  const text = (value: string) =>
    result.push({ kind: "text", id: id(), text: value.trim() });
  const chosen = templates(source)[template];
  if (!chosen?.parts.length) return result;
  for (const part of chosen.parts) {
    if (part === "intro" || part === "heading") {
      text(part === "intro" ? intro : title);
      continue;
    }
    if (typeof part === "string") {
      const section = profileSection(source, part, id());
      if (sectionMarkdown(section)) result.push(section);
      continue;
    }
    if ("text" in part) {
      text(part.text);
      continue;
    }
    const theme = part.theme ? themes.indexOf(part.theme) : -1;
    const items = part.cards
      .map((s) => slugs.indexOf(s))
      .filter((i) => available(source, i) && !needsStar(i))
      .map((i) => {
        const options = defaults(theme < 0 ? mix[i] : theme);
        if (
          slugs[i] === "user-banner" &&
          chosen.parts.includes("about") &&
          user &&
          source.bio
        )
          options.subtitle =
            chosen.name === "Portfolio"
              ? "Selected projects"
              : "@" + source.name;
        return graphic(i, options);
      });
    if (items.length) result.push({ id: id(), kind: "cards", items });
  }
  if (!result.some((b) => b.kind === "cards"))
    result.push({
      id: id(),
      kind: "cards",
      items: [graphic(slugs.indexOf(user ? "user-profile" : "repository"))],
    });
  if (!chosen.parts.includes("social") || !user) {
    result.push({ id: id(), kind: "divider" });
    text(
      "[" +
        (user ? "View my GitHub profile" : "View on GitHub") +
        "](https://github.com/" +
        source.name +
        ")",
    );
  }
  return result;
}
export function cardOptions(row: Graphic[], item: Graphic): Options {
  return row.length > 1 && !badge(slugs.indexOf(item.slug))
    ? { ...item.options, size: "pair" }
    : item.options;
}
const attribute = (url: string) => url.replaceAll("&", "&amp;");
/**
 * README markup for one image. With darkUrl, GitHub shows that image to
 * readers in dark mode. Plain Markdown is used when no HTML is needed.
 */
export function imageMarkup(
  alt: string,
  url: string,
  { darkUrl = "", width = "", html = false } = {},
) {
  if (!darkUrl && !width && !html) return "![" + alt + "](" + url + ")";
  const img =
    "<img" +
    (width ? ' width="' + width + '"' : "") +
    ' alt="' +
    alt +
    '" src="' +
    attribute(url) +
    '" />';
  return darkUrl
    ? '<picture><source media="(prefers-color-scheme: dark)" srcset="' +
        attribute(darkUrl) +
        '" />' +
        img +
        "</picture>"
    : img;
}
export function renderReadme(
  source: Source,
  blocks: Section[],
  origin: string,
  embed: (i: number, o: Options) => string,
  darkMode = false,
) {
  const missing = new Set<string>();
  const markdown = blocks
    .map((section) => {
      if (section.kind === "profile") return sectionMarkdown(section, origin);
      if (section.kind === "text")
        return section.text.trim() ? section.text : "";
      if (section.kind === "divider") return "---";
      return section.items
        .map((item) => {
          const i = slugs.indexOf(item.slug);
          const options = cardOptions(section.items, item);
          const path = available(source, i) && embed(i, options);
          if (!path) {
            missing.add(cards[i] || item.slug);
            return "";
          }
          const dark = darkMode && darkVariant(options);
          return imageMarkup(cards[i] + " for " + source.name, origin + path, {
            darkUrl: dark ? origin + embed(i, dark) : "",
            width: section.items.length === 1 || badge(i) ? "" : "49%",
          });
        })
        .join(" ");
    })
    .filter(Boolean)
    .join("\n\n");
  return { markdown: missing.size ? "" : markdown, missing: [...missing] };
}
const cardImage = /^\/(?:user\/[^/]+|image\/[^/]+\/[^/]+)\/([a-z\d-]+)\.svg$/;
/** The card behind an image URL, or null when the URL is not a card. */
function cardFromUrl(value: string): Graphic | null {
  try {
    const url = new URL(value.replaceAll("&amp;", "&"));
    const [, file] = url.pathname.match(cardImage) || [];
    const slug = url.pathname.startsWith("/user/") ? "user-" + file : file;
    const index = slugs.indexOf(slug as Graphic["slug"]);
    return index < 0
      ? null
      : { slug: slugs[index], options: fromQuery(url.searchParams, index) };
  } catch {
    return null;
  }
}
const imageTag =
  /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?\s*\)|<img\b[^>]*?\bsrc="([^"]+)"[^>]*>/gi;
/**
 * Turn README Markdown back into builder sections. A line made only of card
 * images becomes a card row and a lone "---" a divider; everything else is
 * kept word for word as text sections.
 */
export function importReadme(markdown: string): Section[] {
  const result: Section[] = [];
  const id = () => "import-" + result.length;
  let text: string[] = [];
  let fenced = false;
  const flush = () => {
    const value = text.join("\n").trim();
    if (value) result.push({ id: id(), kind: "text", text: value });
    text = [];
  };
  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (
      !fenced &&
      /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line) &&
      !text.at(-1)?.trim()
    ) {
      flush();
      result.push({ id: id(), kind: "divider" });
      continue;
    }
    // Dark-mode <source> tags repeat the card, so only the <img> counts.
    const images = fenced
      ? ""
      : line.replace(/<\/?picture>|<source\b[^>]*>/gi, "");
    const items = [...images.matchAll(imageTag)].map((m) =>
      cardFromUrl(m[1] || m[2]),
    );
    if (
      items.length &&
      items.every(Boolean) &&
      !images.replace(imageTag, "").trim()
    ) {
      flush();
      result.push({ id: id(), kind: "cards", items: items as Graphic[] });
      continue;
    }
    text.push(line);
  }
  flush();
  return result;
}
export function parseDraft(json: string): Section[] {
  const blocks = JSON.parse(json);
  if (
    !Array.isArray(blocks) ||
    new Set(blocks.map((b) => b.id)).size !== blocks.length ||
    !blocks.every((b) => {
      if (!b || typeof b.id !== "string") return false;
      if (b.kind === "profile") return validProfileSection(b);
      if (b.kind === "text") return typeof b.text === "string";
      if (b.kind === "divider") return true;
      return (
        b.kind === "cards" &&
        Array.isArray(b.items) &&
        b.items.length > 0 &&
        b.items.every(
          ({ slug, options: o }: Graphic) =>
            slugs.includes(slug) &&
            o &&
            Number.isInteger(o.theme) &&
            !!themes[o.theme] &&
            Object.hasOwn(sizes, o.size) &&
            (o.layout === undefined || validLayout(slug, o.layout)) &&
            (o.hideHeader === undefined || typeof o.hideHeader === "boolean") &&
            (o.radius === undefined ||
              (Number.isInteger(o.radius) &&
                o.radius >= 0 &&
                o.radius <= maxRadius(slugs.indexOf(slug)))) &&
            (o.stack === undefined ||
              (slug === "user-tools" && validStack(o.stack))) &&
            (o.logoMode === undefined ||
              ["mono", "brand", "original"].includes(o.logoMode)) &&
            (o.iconBg === undefined || validIconBg(o.iconBg)) &&
            (o.iconShape === undefined ||
              o.iconShape === "circle" ||
              o.iconShape === "square") &&
            (o.minimal === undefined || typeof o.minimal === "boolean") &&
            typeof o.labels === "boolean" &&
            [o.accent, o.title, o.subtitle].every((v) => typeof v === "string"),
        )
      );
    })
  )
    throw new Error("Invalid README draft");
  return blocks;
}
