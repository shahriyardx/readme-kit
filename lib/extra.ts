import { nextTarget } from "./layout-data";
import { textWidth, excerpt, fitLines } from "./typography";
import { portrait, city } from "./images";
import {
  cornerRadius,
  groups,
  cards,
  slugs,
  palettes,
  type Repository,
  type Source,
  isAccount,
  type Options,
} from "./model";
export type Painter = {
  text: (
    x: number,
    y: number,
    t: string,
    size?: number,
    weight?: number,
    color?: string,
    type?: string,
    space?: number,
    max?: number,
    anchor?: string,
  ) => string;
  star: (x: number, y: number, w: number, color?: string) => string;
  burst: (x: number, y: number, r: number) => string;
  ink: string;
  fg: string;
  bg: string;
  mono: string;
  font: string;
};
const sum = (list: number[]) => list.reduce((n, v) => n + v, 0);
const num = (value?: number) =>
  value == null ? "—" : value.toLocaleString("en-US");
const range = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join("");
const shorten = (value: string, length: number) =>
  Array.from(value).length <= length
    ? value
    : Array.from(value)
        .slice(0, length - 1)
        .join("") + "…";
export function badgeImage(
  repo: Source,
  index: number,
  o: Options,
  { text, fg, bg, mono }: Painter,
) {
  const data: Record<string, [string, string]> = isAccount(repo)
    ? {
        followers: ["Followers", String(repo.followers)],
        following: ["Following", String(repo.following)],
        repos: ["Public repos", num(repo.repos)],
        gists: ["Public gists", num(repo.gists)],
        stars: ["Stars earned", num(repo.projects?.stars)],
        contributions: [
          "Contributions",
          num(repo.contributions?.reduce((sum, d) => sum + d.count, 0)),
        ],
        joined: ["Joined", repo.joined || "—"],
      }
    : {
        stars: ["Stars", num(repo.stars)],
        forks: ["Forks", num(repo.forks)],
        watchers: ["Watching", num(repo.watchers)],
        issues: ["Issues", num(repo.issues)],
        pulls: ["Open PRs", num(repo.pulls)],
        language: ["Language", repo.languages[0]?.name || "—"],
        license: ["License", repo.license || "—"],
        contributors: ["Contributors", num(repo.contributorCount)],
        version: ["Release", repo.releases?.[0]?.name || "—"],
        commits: ["Commits", num(repo.commits)],
        branch: ["Branch", repo.branch || "—"],
        tags: ["Tags", num(repo.tags)],
        last: ["Last commit", repo.recent?.[0]?.date || "—"],
        used: ["Used by", num(repo.dependents)],
        custom: [o.title || "Built with", o.subtitle || "ReadmeKit"],
      };
  const [label, value] = data[slugs[index].replace(/^user-/, "").split("-")[0]];
  const accent = /^#[a-f0-9]{6}$/i.test(o.accent)
    ? o.accent
    : palettes[o.theme][2];
  const luminance = [1, 3, 5].reduce((v, i, j) => {
    const channel = parseInt(accent.slice(i, i + 2), 16) / 255;
    const linear =
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    return v + linear * [0.2126, 0.7152, 0.0722][j];
  }, 0);
  const left = Math.min(216, label.length * 8 + 24),
    right = Math.min(360, value.length * 8 + 24);
  const reverse = o.layout === "reverse",
    flat = o.layout === "outline" || o.layout === "dot",
    flag = o.layout === "flag";
  const extra = o.layout === "dot" ? 14 : 0;
  const width = left + right + extra,
    radius = cornerRadius(index, o.radius);
  const accentText = luminance > 0.179 ? "#000000" : "#ffffff";
  const background = flat
    ? extra
      ? `<circle cx="13" cy="14" r="4" fill="${accent}"/>`
      : `<rect x="1" y="1" width="${width - 2}" height="26" rx="${Math.max(0, radius - 1)}" fill="none" stroke="${accent}" stroke-width="2"/><path d="M${left} 6v16" stroke="${fg}" opacity=".4"/>`
    : flag
      ? `<path d="M${left - 4} 0l8 14-8 14H${width}V0Z" fill="${accent}"/>`
      : `<rect x="${reverse ? 0 : left}" width="${right}" height="28" fill="${accent}"/>`;
  const labelX = left / 2 + extra + (reverse ? right : 0);
  const valueX = right / 2 + (reverse ? 0 : left) + extra;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="28" viewBox="0 0 ${width} 28"><clipPath id="badge"><rect width="${width}" height="28" rx="${radius}"/></clipPath><g clip-path="url(#badge)"><rect width="${width}" height="28" fill="${bg}"/>${background}${text(labelX, 18.5, label, 13, 600, fg, mono, 0, left - 18, "middle")}${text(valueX, 18.5, value, 13, 700, flat ? fg : accentText, mono, 0, right - 18, "middle")}</g></svg>`;
}

export const listCard = (slug: string) =>
  ["history", "changelog", "team", "milestones"].includes(slug);
export function extra(
  r: Repository,
  k: number,
  o: Options,
  p: Painter,
): string {
  const { text, burst, star, ink, fg, bg, mono, font } = p,
    slug = slugs[k],
    repo = r.name.split("/")[1];
  const codeColor = o.theme === 2 || o.theme === 5 ? fg : ink;
  const h = (title: string) => text(28, 109, title, 28, 700, fg, font, -0.8);
  const note = (v: string) => text(28, 290, v, 16, 500, fg, mono);
  const rect = (
    x: number,
    y: number,
    w: number,
    height: number,
    c = ink,
    alpha = 1,
    rx = 4,
  ) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${height}" rx="${rx}" fill="${c}" opacity="${alpha}"/>`;
  const block = (x: number, y: number, n: string, label: string, w = 156) =>
    text(x, y, n, 37, 700, fg, font, -1, w) +
    text(x, y + 30, label, 17, 500, fg, mono, 0, w);
  const row = (items: [string, string][], y = 210) =>
    items
      .map(([n, l], i) =>
        block(28 + (i * 548) / items.length, y, n, l, 548 / items.length - 13),
      )
      .join("");
  const headline = (title: string, value: string, description: string) => {
    const size = Math.max(
      22,
      Math.min(84, Math.floor(390 / textWidth(value, 1, font, -3 / 84))),
    );
    return (
      h(title) +
      text(
        26,
        187 + Math.round(size * 0.39),
        value,
        size,
        700,
        fg,
        font,
        -size / 28,
        390,
      ) +
      burst(505, 175, 58) +
      note(description)
    );
  };
  const bars = (values: number[], labels?: string[]) => {
    const width = 544 / values.length,
      max = Math.max(1, ...values);
    return values
      .map((n, i) => {
        const height = (110 * n) / max,
          x = 28 + i * width;
        return (
          rect(
            x,
            256 - height,
            width * 0.8,
            Math.max(2, height),
            ink,
            n === max ? 1 : 0.64,
            Math.min(5, width / 4),
          ) +
          (labels
            ? text(x, 285, labels[i], 17, 600, fg, mono) +
              text(x, 246 - height, num(n), 14, 500, fg, mono, 0, width - 4)
            : "")
        );
      })
      .join("");
  };
  const list = (title: string, rows: [string, string][]) => {
    const square = o.size === "square",
      pair = o.size === "pair";
    const end =
      o.size === "wide"
        ? o.hideHeader
          ? 932
          : 658
        : o.size === "social"
          ? 612
          : 572;
    const size = square ? 21 : 19,
      detail = square ? 18 : 17;
    const count = Math.min(4, rows.length);
    const start = square ? 176 : pair ? 152 : 122,
      bottom = square ? 572 : pair ? 417 : 294;
    const gap = (bottom - start) / count;
    return (
      text(
        28,
        square ? 147 : pair ? 124 : 109,
        title,
        square ? 34 : 28,
        700,
        fg,
        font,
        -0.8,
      ) +
      rows
        .slice(0, 4)
        .map(([left, right], i) => {
          const rightWidth = Math.min(
            173,
            Math.ceil(textWidth(right, detail, mono)),
          );
          const availableWidth = end - 28 - rightWidth - 22;
          const lines = fitLines(
            left,
            availableWidth,
            size,
            square ? 3 : pair ? 2 : 1,
          );
          const center = start + gap * (i + 0.5);
          return (
            lines
              .map((line, j) =>
                text(
                  28,
                  center +
                    size * 0.35 +
                    (j - (lines.length - 1) / 2) * size * 1.25,
                  line,
                  size,
                  600,
                  fg,
                  font,
                  0,
                  availableWidth,
                ),
              )
              .join("") +
            text(
              end,
              center + detail * 0.35,
              right,
              detail,
              500,
              fg,
              mono,
              0,
              rightWidth,
              "end",
            ) +
            (i ? rect(28, start + i * gap, end - 28, 1, fg, 0.18) : "")
          );
        })
        .join("")
    );
  };
  const history = r.history,
    growth = history.map((d, i) => d.value - (history[i - 1]?.value || 0));
  const weeks = r.activity.map(sum),
    days = r.activity.flat();
  const release = r.releases?.[0];
  const title = o.title || repo;
  const subtitle = o.subtitle || excerpt(r.description || r.name, 54);
  if (
    o.size === "square" &&
    !listCard(slug) &&
    !["calendar", "snake", "city", "skyline"].includes(slug)
  ) {
    // Square posters use more vertical space for the content and a separate metadata row.
    const content = extra(
      r,
      k,
      { ...o, size: "landscape" },
      {
        ...p,
        text: (x, y, t, size = 17, weight, c, type, space, max, anchor) =>
          text(
            x,
            y,
            t,
            Math.min(size * 1.13, size + 6),
            weight,
            c,
            type,
            space,
            max,
            anchor,
          ),
      },
    );
    const compact = [
      "stats",
      "social",
      "profile",
      "thanks",
      "community",
      "topics",
      "markdown",
      "launch",
      "snippet",
      "terminal",
      "typing",
      "divider",
      "stack",
      "branch",
    ].includes(slug);
    const footer =
      rect(30, 493, 540, 1, fg, 0.22, 0) +
      (compact
        ? text(
            30,
            550,
            slug === "profile" && !o.hideHeader
              ? r.profile!.bio || r.profile!.type
              : r.website || "github.com/" + r.name,
            21,
            600,
            fg,
            font,
            -0.4,
            535,
          )
        : row(
            [
              [num(r.stars), "Stars"],
              [num(r.forks), "Forks"],
              [num(r.watchers), "Watching"],
            ],
            542,
          ));
    const tag = groups[k].toUpperCase();
    return (
      (o.hideHeader
        ? ""
        : text(572, 64, tag, 17, 700, fg, mono, 1.5, 142, "end")) +
      `<g transform="translate(0 106)">${content}</g>` +
      footer
    );
  }
  switch (slug) {
    case "stats":
      return range(6, (i) => {
        const x = 28 + (i % 3) * 185,
          y = 82 + Math.floor(i / 3) * 110;
        return (
          rect(x, y, 174, 100, ink, 0.11, 12) +
          block(
            x + 13,
            y + 45,
            num(
              [r.stars, r.forks, r.watchers, r.commits, r.issues, r.pulls][i],
            ),
            ["Stars", "Forks", "Watching", "Commits", "Issues", "Open PRs"][i],
            147,
          )
        );
      });
    case "profile": {
      const profile = r.profile!;
      if (o.hideHeader)
        return (
          h(profile.type + " · since " + profile.joined.slice(0, 4)) +
          text(28, 158, profile.bio, 20, 550) +
          row(
            [
              [num(profile.repos), "Public repos"],
              [num(profile.followers), "Followers"],
              [num(profile.following), "Following"],
            ],
            229,
          )
        );
      return (
        (portrait(r.avatar, 28, 87, 78, "profile") ||
          rect(28, 87, 78, 78, ink, 0.2, 39) +
            text(
              67,
              140,
              profile.name[0].toUpperCase(),
              40,
              700,
              fg,
              font,
              0,
              65,
              "middle",
            )) +
        text(125, 120, profile.name, 32, 700, fg, font, -1, 420) +
        text(
          125,
          150,
          profile.type + " · since " + profile.joined.slice(0, 4),
          18,
          500,
          fg,
          mono,
        ) +
        row(
          [
            [num(profile.repos), "Public repos"],
            [num(profile.followers), "Followers"],
            [num(profile.following), "Following"],
          ],
          230,
        )
      );
    }
    case "social":
      return (
        text(27, 157, title, 62, 700, fg, font, -2, 510) +
        text(29, 202, subtitle, 23, 500, fg) +
        star(28, 251, 28) +
        text(
          67,
          274,
          num(r.stars) +
            (r.stars === 1 ? " star" : " stars") +
            " / " +
            num(r.forks) +
            (r.forks === 1 ? " fork" : " forks"),
          21,
          500,
          fg,
          mono,
        )
      );
    case "contributors":
      return (
        h(num(r.contributorCount) + " contributors") +
        (r.contributors || [])
          .slice(0, 12)
          .map((c, i) => {
            const cols = Math.min(
                4,
                Math.max(2, Math.ceil((r.contributors?.length || 0) / 3)),
              ),
              x = 28 + ((i % cols) * 548) / cols,
              rows = Math.ceil(Math.min(12, r.contributors!.length) / cols),
              y = 130 + (3 - rows) * 28 + Math.floor(i / cols) * 56;
            return (
              (portrait(
                r.portraits?.[i] || undefined,
                x,
                y,
                34,
                "contributor" + i,
              ) ||
                rect(x, y, 34, 34, ink, 0.16 + (i % 4) * 0.06, 17) +
                  text(
                    x + 17,
                    y + 23,
                    c[0].toUpperCase(),
                    17,
                    700,
                    fg,
                    mono,
                    0,
                    25,
                    "middle",
                  )) +
              text(
                x + 41,
                y + 22,
                shorten(c.replace(/\[bot\]$/, ""), cols < 4 ? 22 : 12),
                16,
                600,
                fg,
                font,
                0,
                548 / cols - 51,
              )
            );
          })
          .join("")
      );
    case "weekly-stars":
      return (
        h("Stars by week") +
        bars(growth.slice(-52)) +
        note(
          "Last " +
            Math.min(52, growth.length) +
            " weeks · " +
            num(sum(growth.slice(-52))) +
            " stars",
        )
      );
    case "release":
      return (
        text(30, 124, "NEW RELEASE", 19, 600, fg, mono, 3) +
        text(26, 209, release!.name, 65, 700, fg, font, -2, 526) +
        note(release!.date) +
        star(488, 239, 40) +
        star(539, 219, 24)
      );
    case "calendar":
    case "snake": {
      const square = o.size === "square" || o.size === "pair",
        pair = o.size === "pair";
      const half = square ? 26 : 52;
      const pitch = 544 / half,
        step = pair ? 15 : square ? 20 : 18,
        max = Math.max(...days, 1);
      const start = pair ? 151 : square ? 186 : 134;
      const lines = square && weeks.length > 26 ? 2 : 1;
      let grid = square
        ? text(
            29,
            pair ? 130 : 155,
            num(sum(weeks)),
            pair ? 46 : 51,
            800,
            fg,
            font,
            -1.8,
            220,
          ) +
          text(
            572,
            pair ? 128 : 151,
            "Commits · " + weeks.length + " weeks",
            21,
            600,
            fg,
            font,
            -0.4,
            295,
            "end",
          )
        : h(
            slug === "calendar" ? num(sum(weeks)) + " commits" : "Commit trail",
          );
      const y = (week: number, day: number) =>
        start + day * step + Math.floor(week / half) * (pair ? 122 : 168);
      grid += range(days.length, (i) => {
        const week = Math.floor(i / 7);
        return rect(
          30 + (week % half) * pitch,
          y(week, i % 7),
          pitch - (square ? 4 : 2),
          step - 3,
          ink,
          days[i] ? 0.3 + 0.7 * Math.sqrt(days[i] / max) : 0.12,
          square ? 3.5 : 2,
        );
      });
      if (square) {
        grid +=
          text(
            30,
            pair ? 418 : 544,
            slug === "snake" ? "Commit trail" : "Commit calendar",
            21,
            650,
            fg,
            font,
            -0.5,
          ) +
          text(347, pair ? 417 : 543, "Less", 16, 500) +
          range(5, (i) =>
            rect(
              391 + i * 26,
              pair ? 401 : 527,
              21,
              21,
              ink,
              [0.12, 0.32, 0.52, 0.76, 1][i],
            ),
          ) +
          text(525, pair ? 417 : 543, "More", 16, 500);
      } else grid += note("Last " + weeks.length + " weeks");
      if (slug === "snake") {
        const path =
          "M36 " +
          (start + 8) +
          range(
            7 * lines,
            (i) =>
              (i % 2 ? "H36" : "H564") +
              (i === 7 * lines - 1
                ? ""
                : "V" + (y(Math.floor((i + 1) / 7) * half, (i + 1) % 7) + 8)),
          );
        grid += `<path d="${path}" fill="none" pathLength="1000" stroke="${fg}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="20 980"><animate attributeName="stroke-dashoffset" from="0" to="-1000" dur="22s" repeatCount="indefinite"/></path>`;
      }
      return grid;
    }
    case "typing":
      return (
        text(28, 116, o.subtitle || "$ echo", 21, 500, fg, mono) +
        `<clipPath id="reveal"><rect x="28" y="135" width="544" height="105"><animate attributeName="width" values="0;544;544;0" keyTimes="0;.6;.9;1" dur="5s" repeatCount="indefinite"/></rect></clipPath><g clip-path="url(#reveal)">` +
        text(
          28,
          211,
          (o.title || "Hello, " + repo) + "_",
          51,
          700,
          codeColor,
          mono,
          -2,
          532,
        ) +
        "</g>"
      );
    case "milestones": {
      const historyRows: [string, string][] = [];
      for (let n = 1; n <= r.stars; n *= 10)
        for (const step of [n, 2 * n, 5 * n]) {
          const date = history.find((d) => d.value >= step)?.date;
          if (date) historyRows.push([num(step) + " stars", date]);
        }
      return list("Star milestones", historyRows.slice(-4).reverse());
    }
    case "commits":
      return (
        h("Weekly commits") +
        bars(weeks.slice(-26)) +
        note(
          num(sum(weeks.slice(-26))) +
            " commits · last " +
            Math.min(26, weeks.length) +
            " weeks",
        )
      );
    case "pulls": {
      const w = (544 * r.issues!) / Math.max(1, r.issues! + r.pulls!);
      return (
        h("Open on GitHub") +
        row(
          [
            [num(r.issues), "Issues"],
            [num(r.pulls), "Pull requests"],
          ],
          184,
        ) +
        rect(28, 248, w, 25) +
        rect(28 + w, 248, 544 - w, 25, ink, r.issues || r.pulls ? 0.36 : 0.12)
      );
    }
    case "goal": {
      const target = nextTarget(r.stars);
      return (
        h("Next milestone") +
        star(28, 148, 40) +
        text(
          82,
          182,
          num(r.stars) + " / " + num(target),
          43,
          700,
          fg,
          font,
          -2,
        ) +
        rect(28, 211, 544, 19, ink, 0.15, 10) +
        rect(28, 211, (544 * r.stars) / target, 19, ink, 1, 10) +
        note(num(target - r.stars) + " stars to go")
      );
    }
    case "city":
      return (
        city(r.activity, ink, o.size === "square") +
        (o.size === "square"
          ? text(29, 546, num(sum(weeks.slice(-26))) + " commits", 27, 700) +
            text(573, 546, "Last 26 weeks", 18, 500, fg, font, 0, 210, "end")
          : "")
      );
    case "skyline": {
      const max = Math.max(...weeks, 1);
      const square = o.size === "square";
      const bottom = square ? 600 : o.size === "pair" ? 450 : 320;
      const left = o.size === "social" ? -20 : 0;
      const top = square ? 195 : 132;
      return (
        text(28, square ? 153 : 111, "Commit skyline", square ? 36 : 26, 700) +
        range(weeks.length, (i) => {
          const w = (600 - 2 * left) / weeks.length,
            height = 14 + ((bottom - top - 14) * weeks[i]) / max;
          return (
            rect(
              left + i * w,
              bottom - height,
              w - 1,
              height,
              o.theme === 3 ? "#201438" : ink,
              0.96,
              0,
            ) +
            range(Math.floor((height - 7) / 12), (j) =>
              rect(
                left + i * w + 3,
                bottom - 10 - j * 12,
                w * 0.4,
                4,
                o.theme === 3 ? fg : bg,
                0.7,
                1,
              ),
            )
          );
        })
      );
    }
    case "stack":
      return (
        h("Languages by size") +
        r.languages
          .slice(0, 5)
          .map(
            ({ name, percentage: v }, i) =>
              text(28, 146 + i * 35, name, 17, 600, fg, font, 0, 140) +
              rect(177, 133 + i * 35, 307, 13, ink, 0.13) +
              rect(177, 133 + i * 35, (307 * v) / 100, 13) +
              text(
                570,
                146 + i * 35,
                Number(v.toFixed(1)) + "%",
                16,
                500,
                fg,
                mono,
                0,
                78,
                "end",
              ),
          )
          .join("")
      );
    case "terminal":
    case "snippet":
      return (
        rect(28, 90, 544, 192, ink, 0.09, 12) +
        range(3, (i) =>
          rect(
            48 + i * 21,
            109,
            12,
            12,
            ["#fc6758", "#efbd51", "#55c359"][i],
            1,
            6,
          ),
        ) +
        text(
          122,
          120,
          slug === "snippet" ? o.subtitle || "main.ts" : "Terminal",
          15,
          500,
          fg,
          mono,
        ) +
        text(
          48,
          183,
          slug === "snippet"
            ? o.title || 'import { App } from "' + repo + '"'
            : "$ " + (o.title || "git clone https://github.com/" + r.name),
          21,
          500,
          codeColor,
          mono,
          0,
          504,
        ) +
        text(
          48,
          234,
          slug === "snippet" ? "" : o.subtitle || "cd " + repo,
          21,
          500,
          fg,
          mono,
          0,
          504,
        )
      );
    case "changelog":
      return list(
        "Recent releases",
        (r.releases || []).map((v) => [v.name, v.date]),
      );
    case "days":
      return (
        h("Commits by weekday") +
        bars(
          Array.from({ length: 7 }, (_, i) => sum(r.activity.map((w) => w[i]))),
          ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
        )
      );
    case "thanks":
      return (
        text(27, 181, "Thank you!", 76, 700, fg, font, -3, 411) +
        star(471, 100, 87) +
        note(
          r.contributorCount
            ? num(r.contributorCount) +
                " contributors · " +
                num(r.stars) +
                " stars"
            : num(r.stars) + " GitHub stars",
        )
      );
    case "age":
      return headline(
        "Project age",
        num(
          Math.max(
            0,
            Math.floor(
              (Date.parse(r.updated) - Date.parse(r.created!)) / 86400000,
            ),
          ),
        ) + " days",
        "Created " + r.created,
      );
    case "streak": {
      let current = 0,
        longest = 0;
      for (const v of days) {
        current = v ? current + 1 : 0;
        longest = Math.max(current, longest);
      }
      return (
        h("Commit streaks") +
        row(
          [
            [num(longest), "Best streak"],
            [num(days.filter(Boolean).length), "Active days"],
            [num(weeks.filter(Boolean).length), "Active weeks"],
          ],
          192,
        ) +
        note("Last " + weeks.length + " weeks · best streak in days")
      );
    }
    case "momentum":
      return (
        h("Stars gained") +
        row(
          [4, 13, 52].map(
            (n) =>
              [
                "+" + num(sum(growth.slice(-n))),
                Math.min(n, growth.length) + " weeks",
              ] as [string, string],
          ),
          197,
        ) +
        note("Through week of " + history.at(-1)?.date)
      );
    case "topics":
      return (
        h("Project topics") +
        (r.topics || [])
          .slice(0, 9)
          .map(
            (topic, i) =>
              rect(
                28 + (i % 3) * 185,
                128 + Math.floor(i / 3) * 54,
                174,
                40,
                ink,
                0.13,
                20,
              ) +
              text(
                115 + (i % 3) * 185,
                154 + Math.floor(i / 3) * 54,
                "#" + topic,
                17,
                500,
                fg,
                mono,
                0,
                150,
                "middle",
              ),
          )
          .join("")
      );
    case "version":
      return headline("Latest release", release!.name, release!.date);
    case "recap":
      return (
        h("Last " + weeks.length + " weeks") +
        row(
          [
            [num(sum(weeks)), "Commits"],
            [num(days.filter(Boolean).length), "Active days"],
            [num(Math.max(...weeks)), "Best week"],
          ],
          186,
        ) +
        range(weeks.length, (i) =>
          rect(
            28 + (i * 544) / weeks.length,
            289 - (weeks[i] * 48) / Math.max(...weeks, 1),
            544 / weeks.length - 2,
            2 + (weeks[i] * 48) / Math.max(...weeks, 1),
            ink,
            0.93,
            1,
          ),
        )
      );
    case "team": {
      const authors = new Map<string, number>();
      r.recent?.forEach((c) =>
        authors.set(c.author, (authors.get(c.author) || 0) + 1),
      );
      return list(
        "Last " + r.recent?.length + " commits",
        [...authors.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([name, n]) => [
            name || "Unknown",
            n + " commit" + (n === 1 ? "" : "s"),
          ]),
      );
    }
    case "code": {
      const changes = r.changes!,
        adds = sum(changes.map((c) => c[1])),
        removed = -sum(changes.map((c) => c[2])),
        mx = Math.max(1, ...changes.flatMap((c) => [c[1], -c[2]]));
      return (
        h("Code changes") +
        changes
          .map(
            ([, a, b], i) =>
              rect(
                28 + i * 21,
                199 - (a * 71) / mx,
                17,
                1 + (a * 71) / mx,
                ink,
                1,
                2,
              ) +
              rect(28 + i * 21, 203, 17, 1 - (b * 52) / mx, "#fa805a", 1, 2),
          )
          .join("") +
        note(
          "+" +
            num(adds) +
            "  /  −" +
            num(removed) +
            " lines · " +
            changes.length +
            " weeks",
        )
      );
    }
    case "quote": {
      const phrase = o.title || excerpt(r.description, 62) || repo;
      // Prefer a break between words close to the visual midpoint.
      const width = textWidth(phrase, 29, font, -1);
      let split = phrase.length;
      if (width > 480) {
        let best = width;
        for (const match of phrase.matchAll(/\s+/g)) {
          const diff = Math.abs(
            width / 2 - textWidth(phrase.slice(0, match.index), 29, font, -1),
          );
          if (diff < best) {
            best = diff;
            split = match.index;
          }
        }
      }
      return (
        text(24, 158, "“", 91, 700, ink, font) +
        text(
          80,
          split === phrase.length ? 178 : 156,
          phrase.slice(0, split),
          29,
          650,
          fg,
          font,
          -1,
          480,
        ) +
        text(80, 202, phrase.slice(split).trim(), 29, 650, fg, font, -1, 480) +
        note("— " + (o.subtitle || r.name))
      );
    }
    case "history":
      return list(
        "Latest commits",
        (r.recent || []).map((c) => [c.message, c.hash]),
      );
    case "launch":
      return (
        text(28, 115, "INTRODUCING", 18, 600, fg, mono, 4) +
        text(26, 211, title, 79, 700, fg, font, -3, 398) +
        burst(500, 163, 69) +
        note(subtitle)
      );
    case "divider":
      return (
        rect(28, 161, 112, 3) +
        rect(460, 161, 112, 3) +
        text(
          300,
          175,
          o.title || "Getting started",
          34,
          700,
          fg,
          font,
          -1,
          280,
          "middle",
        )
      );
    case "branch":
      return (
        h("Repository refs") +
        row(
          [
            [num(r.branches), "Branches"],
            [num(r.tags), "Tags"],
          ],
          185,
        ) +
        note("Default branch / " + r.branch)
      );
    case "community":
      return (
        h("Community") +
        row(
          [
            [num(r.contributorCount), "Contributors"],
            [num(r.forks), "Forks"],
            [num(r.watchers), "Watchers"],
          ],
          194,
        ) +
        note(
          r.dependents
            ? "Used by " + num(r.dependents) + " dependents"
            : r.name,
        )
      );
    case "license":
      return headline("Project license", r.license!, r.name);
    case "peak": {
      const peak = Math.max(...growth);
      return headline(
        "Best week for stars",
        "+" + num(peak),
        "Week of " + history[growth.indexOf(peak)].date,
      );
    }
    case "markdown":
      return (
        text(300, 171, title, 72, 700, fg, font, -3, 530, "middle") +
        text(300, 232, subtitle, 24, 500, fg, font, 0, 518, "middle")
      );
    case "footer":
      return (
        star(277, 87, 46) +
        text(
          300,
          193,
          o.title || "Thanks for visiting",
          40,
          700,
          fg,
          font,
          -2,
          536,
          "middle",
        ) +
        text(
          300,
          247,
          o.subtitle || "github.com/" + r.name,
          18,
          500,
          fg,
          mono,
          0,
          532,
          "middle",
        )
      );
    default:
      return h(cards[k]);
  }
}
