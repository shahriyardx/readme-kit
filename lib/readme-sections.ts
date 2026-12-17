import { isAccount, type Source } from "./model";

import {
  type IconStyle,
  type Network,
  iconStyles,
  networks,
  iconPath,
  detectNetwork,
} from "./profile-icons";
export const sectionNames = {
  about: "About Me",
  stack: "Tech Stack",
  social: "Social Links",
  featured: "Featured Projects",
} as const;
export type SectionType = keyof typeof sectionNames;
export type LinkEntry = {
  platform?: Network;
  name: string;
  url: string;
  description: string;
};
export type ProfileSection = {
  id: string;
  kind: "profile";
  heading: string;
  style?: IconStyle;
} & (
  | { type: "about" | "stack"; body: string }
  | {
      type: "social" | "featured";
      links: LinkEntry[];
      layout: "inline" | "list" | "table";
    }
);
export const escapeMarkdown = (s: string) =>
  s.replace(/[\\`*_{}[\]()<>#!|~]/g, "\\$&");
export function projectChoices(source: Source): LinkEntry[] {
  if (!isAccount(source))
    return [
      {
        name: source.name.split("/")[1],
        url: "https://github.com/" + source.name,
        description: source.description,
      },
    ];
  const names = new Set(
    [...(source.projects?.top ?? []), ...(source.projects?.recent ?? [])].map(
      (p) => p.name,
    ),
  );
  return Array.from(names, (name) => ({
    name,
    url: "https://github.com/" + source.name + "/" + encodeURIComponent(name),
    description: "",
  }));
}
export function profileSection(
  source: Source,
  type: SectionType,
  id: string,
): ProfileSection {
  const base = { id, kind: "profile" as const, heading: sectionNames[type] };
  const user = isAccount(source);
  const login = source.name.split("/")[0];
  switch (type) {
    case "about":
      return {
        ...base,
        type,
        body: escapeMarkdown((user ? source.bio : source.profile?.bio) || ""),
      };
    case "stack":
      return {
        ...base,
        type,
        body: (user ? (source.projects?.languages ?? []) : source.languages)
          .slice(0, 8)
          .map((l) => l.name)
          .join(", "),
      };
    case "social":
      return {
        ...base,
        type,
        links: [
          {
            name: "GitHub",
            url: "https://github.com/" + login,
            description: "",
          },
        ],
        layout: "inline",
      };
    case "featured":
      return {
        ...base,
        type,
        links: projectChoices(source).slice(0, 3),
        layout: "list",
      };
  }
}
export function stackItems(body: string) {
  return [
    ...new Set(
      body
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
}
export function safeLink(value: string) {
  try {
    const url = new URL(value.trim());
    if (
      !["https:", "http:", "mailto:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      return "";
    return url.href
      .replaceAll("(", "%28")
      .replaceAll(")", "%29")
      .replaceAll("|", "%7C");
  } catch {
    return "";
  }
}
const inline = (s: string) => escapeMarkdown(s.trim().replace(/[\r\n]+/g, " "));
export function showsLogos(section: ProfileSection) {
  return (
    (section.type === "stack" || section.type === "social") &&
    section.style !== "text"
  );
}
export function sectionMarkdown(section: ProfileSection, origin = "") {
  const icon = (name: string, network?: Network) =>
    "![" +
    inline(name) +
    "](" +
    origin +
    iconPath(name, section.style ?? "badge", network) +
    ")";
  let body = "";
  if (section.type === "about") body = section.body.trim();
  else if (section.type === "stack")
    body = stackItems(section.body)
      .map((name) =>
        showsLogos(section) ? icon(name) : "`" + name.replaceAll("`", "") + "`",
      )
      .join(" ");
  else if ("links" in section) {
    const entries = section.links.filter(
      (l) => l.name.trim() && safeLink(l.url),
    );
    const link = (l: LinkEntry) =>
      "[" +
      (showsLogos(section)
        ? icon(l.name, l.platform ?? detectNetwork(l.url, l.name))
        : inline(l.name)) +
      "](" +
      safeLink(l.url) +
      ")";
    if (section.layout === "table" && entries.length)
      body =
        "| Project | Description |\n| --- | --- |\n" +
        entries
          .map((l) => "| " + link(l) + " | " + inline(l.description) + " |")
          .join("\n");
    else if (section.layout === "inline")
      body = entries.map(link).join(showsLogos(section) ? " " : " · ");
    else
      body = entries
        .map(
          (l) =>
            "- " +
            link(l) +
            (l.description.trim() ? " — " + inline(l.description) : ""),
        )
        .join("\n");
  }
  if (!body) return "";
  return (
    (section.heading.trim() ? "## " + inline(section.heading) + "\n\n" : "") +
    body
  );
}
export function validProfileSection(section: ProfileSection) {
  if (
    section.style !== undefined &&
    (typeof section.style !== "string" ||
      !Object.hasOwn(iconStyles, section.style))
  )
    return false;
  if (typeof section.heading !== "string") return false;
  if (section.type === "about" || section.type === "stack")
    return typeof section.body === "string";
  return (
    (section.type === "social" || section.type === "featured") &&
    (section.layout === "list" ||
      section.layout === (section.type === "social" ? "inline" : "table")) &&
    Array.isArray(section.links) &&
    section.links.length > 0 &&
    section.links.every(
      (l) =>
        l &&
        typeof l.name === "string" &&
        !!l.name.trim() &&
        typeof l.description === "string" &&
        (l.platform === undefined ||
          (typeof l.platform === "string" &&
            Object.hasOwn(networks, l.platform))) &&
        typeof l.url === "string" &&
        !!safeLink(l.url),
    )
  );
}
