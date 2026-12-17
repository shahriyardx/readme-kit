import { icons as devicon } from "@iconify-json/devicon";
import { icons as plainIcons } from "@iconify-json/devicon-plain";
import { icons as remix } from "@iconify-json/ri";
import * as simple from "simple-icons";
import { type IconStyle, type Network, networks } from "./profile-icons";
import { type Technology, validStack } from "./stack";
import { textWidth } from "./typography";

const aliases = new Map(
  Object.entries({
    js: "javascript",
    ts: "typescript",
    jsx: "react",
    tsx: "react",
    reactjs: "react",
    vue: "vuejs",
    node: "nodejs",
    next: "nextjs",
    nuxt: "nuxtjs",
    expressjs: "express",
    nestjs: "nestjs",
    html: "html5",
    tailwind: "tailwindcss",
    shell: "bash",
    sh: "bash",
    zsh: "bash",
    "c++": "cplusplus",
    "c#": "csharp",
    "f#": "fsharp",
    dotnet: "dot-net",
    aspnet: "dotnetcore",
    postgres: "postgresql",
    py: "python",
    golang: "go",
    mongo: "mongodb",
    gcp: "googlecloud",
    aws: "amazonwebservices",
    k8s: "kubernetes",
    springboot: "springboot",
    ror: "rails-wordmark",
    rubyonrails: "rails-wordmark",
    windows: "windows11",
    md: "markdown",
    deno: "denojs",
    solid: "solidjs",
    cpp: "cplusplus",
    cs: "csharp",
  }),
);

const keyFor = (name: string) => name.toLowerCase().replace(/[^a-z0-9+#]/g, "");
const byName = new Map<string, simple.SimpleIcon>();
const names = new Map<string, string>();
const brandFallback: Record<string, string> = {
  csharp: "7433ae",
  nodejs: "47983b",
  java: "ec6821",
  amazonwebservices: "eb9415",
  vscode: "147acc",
  azure: "0078d4",
  windows11: "0078d4",
};
for (const graphic of Object.values(simple)) {
  if (!graphic?.slug) continue;
  const key = keyFor(graphic.title);
  if (!key) continue;
  byName.set(key, graphic);
  byName.set(graphic.slug, graphic);
  if (validStack([graphic.title])) names.set(key, graphic.title);
}
for (const id of Object.keys(devicon.icons)) {
  if (!id.includes("-") && !names.has(id))
    names.set(id, id[0].toUpperCase() + id.slice(1));
}
const popular = [
  "React",
  "Next.js",
  "Node.js",
  "Tailwind CSS",
  "Docker",
  "PostgreSQL",
  "Python",
  "Go",
  "Rust",
  "Figma",
  "Git",
  "Linux",
  "JavaScript",
  "TypeScript",
  "HTML5",
  "CSS",
  "Vue.js",
  "Angular",
  "Svelte",
  "Redis",
  "MongoDB",
  "Kubernetes",
  "AWS",
  "Java",
  "C#",
  "C++",
  "PHP",
  "Swift",
  "Kotlin",
  "Flutter",
  "Ruby",
  "GitHub",
  "Supabase",
  "Vercel",
  "Bun",
  "VS Code",
  "Shell",
  "Drizzle",
  "Prisma",
  "React Native",
  "SQLite",
  "MySQL",
  "GraphQL",
  "Azure",
  "Django",
  "FastAPI",
  "Laravel",
  "Express",
];
for (const name of popular) names.set(keyFor(name), name);
export const technologies = [
  ...new Set([
    ...popular,
    ...Array.from(names.values()).sort((a, b) => a.localeCompare(b)),
  ]),
];
function lookup(name: string) {
  const key = keyFor(name),
    slug = aliases.get(key) ?? key;
  // Shell is a language in this context. Use GNU Bash rather than the oil company.
  const simpleIcon =
    slug === "bash"
      ? byName.get("gnubash")
      : (byName.get(slug) ?? byName.get(key));
  const plain = plainIcons.icons[slug];
  return {
    slug,
    simpleIcon,
    plain: plain && Object.hasOwn(plain, "body") ? plain : undefined,
  };
}
function flatMark(name: string) {
  const { simpleIcon, plain, slug } = lookup(name);
  if (simpleIcon)
    return {
      body: `<path fill="currentColor" d="${simpleIcon.path}"/>`,
      size: 24,
      color: "#" + simpleIcon.hex,
    };
  if (plain)
    return {
      body: plain.body,
      size: 128,
      color: "#" + (brandFallback[slug] ?? "343c49"),
    };
  // Devicon omits a separate plain variant for many single-color originals.
  const body = devicon.icons[slug]?.body;
  if (body && !body.includes("url(")) {
    const fills = new Set(
      Array.from(body.matchAll(/fill="(#[a-f0-9]{6})"/gi), (m) => m[1]),
    );
    if (fills.size <= 1)
      return {
        body:
          '<g fill="currentColor">' +
          body.replace(/fill="#[a-f0-9]{6}"/gi, 'fill="currentColor"') +
          "</g>",
        size: 128,
        color: [...fills][0] ?? "#343c49",
      };
  }
}
export function technology(name: string): Technology {
  const original = technologyMark(name),
    flat = flatMark(name);
  const svg =
    flat &&
    `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 ${flat.size} ${flat.size}">${flat.body}</svg>`;
  return {
    name,
    icon: original && Buffer.from(original).toString("base64"),
    flat: svg && Buffer.from(svg).toString("base64"),
    brand: flat?.color,
  };
}

function symbol(name: string, network?: Network) {
  if (network) {
    const [, key, color] = networks[network];
    return {
      glyph: remix.icons[key],
      size: 24,
      color,
      known: network !== "website",
    };
  }
  const { slug } = lookup(name);
  const glyph = devicon.icons[slug] ?? devicon.icons[slug + "-wordmark"];
  if (glyph && Object.hasOwn(glyph, "body"))
    return { glyph, size: 128, color: "#111827", known: true };
  const flat = flatMark(name);
  if (flat)
    return {
      glyph: { body: flat.body, width: flat.size, height: flat.size },
      size: flat.size,
      color: flat.color,
      known: true,
    };
  return {
    glyph: remix.icons["code-s-slash-fill"],
    size: 24,
    color: "#526076",
    known: false,
  };
}
const escapeXml = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// Tech stack cards draw the tile and its label separately at the selected size.
export function technologyMark(name: string) {
  const { glyph, size, color, known } = symbol(name);
  if (!known) return undefined;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="128" height="128" viewBox="0 0 ${glyph.width ?? size} ${glyph.height ?? size}" color="${color}">${glyph.body}</svg>`;
}
export function logoSVG(
  name: string,
  style: Exclude<IconStyle, "text">,
  network?: Network,
) {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: strips control characters from untrusted text.
  const chars = Array.from(name.replace(/[\x00-\x1f]/g, " ").trim());
  const label =
    chars.length > 36 ? chars.slice(0, 35).join("") + "…" : chars.join("");
  const mono = style === "mono";
  const flat = mono && !network && flatMark(name);
  const { glyph, size, color, known } = flat
    ? {
        glyph: { body: flat.body, width: flat.size, height: flat.size },
        size: flat.size,
        color: "#191e27",
        known: true,
      }
    : symbol(name, network);
  const tile = (style === "icons" || mono) && known;
  const dark = style === "dark";
  const height = tile ? 44 : 32;
  const width = tile ? 44 : Math.ceil(textWidth(label, 13) + 45);
  const background = dark ? "#181c24" : "#ffffff";
  const y = tile ? 8 : 7,
    side = tile ? 28 : 18;
  const shape = `<svg x="8" y="${y}" width="${side}" height="${side}" viewBox="0 0 ${glyph.width ?? size} ${glyph.height ?? size}" color="${mono ? "#191e27" : color}">${glyph.body}</svg>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"><title>${escapeXml(label)}</title><rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="${tile ? 11 : 8}" fill="${background}" stroke="${dark ? "#363e4a" : "#d8dee5"}"/>${dark ? '<rect x="5" y="4" width="24" height="24" rx="6" fill="white"/>' : ""}${shape}${tile ? "" : `<text x="33" y="20.6" font-size="13" font-weight="600" font-family="Arial,Helvetica,sans-serif" fill="${dark ? "#fff" : "#20252d"}">${escapeXml(label)}</text>`}</svg>`;
}
