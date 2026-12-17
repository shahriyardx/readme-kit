import qrcode from "qrcode-generator";
import type { Painter } from "./extra";
import { type Account, cards, type Options, palettes, slugs } from "./model";
import { stackName, type Technology } from "./stack";
import { textWidth } from "./typography";

const num = (n: number) => n.toLocaleString("en-US");
const total = (counts: number[]) => counts.reduce((s, n) => s + n, 0);
const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
export function strongestWeek(counts: number[]) {
  let sum = total(counts.slice(0, 7)),
    best = sum,
    start = 0;
  for (let i = 7; i < counts.length; i++) {
    sum += counts[i] - counts[i - 7];
    if (sum > best) {
      best = sum;
      start = i - 6;
    }
  }
  return { start, best };
}

function darkColor(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return (
    0.299 * (value >> 16) +
      0.587 * ((value >> 8) & 255) +
      0.114 * (value & 255) <
    126
  );
}

function readableBrand(brand: string, bg: string, foreground: string) {
  const rgb = (hex: string) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const a = rgb(brand),
    b = rgb(foreground);
  const luminance = (channels: number[]) =>
    channels.reduce(
      (sum, value, i) =>
        sum + (value / 255) ** 2.2 * [0.2126, 0.7152, 0.0722][i],
      0,
    ) + 0.05;
  const base = luminance(rgb(bg));
  for (let i = 0; i <= 10; i++) {
    const c = a.map((n, j) => Math.round(n + ((b[j] - n) * i) / 10));
    const ratio = luminance(c) / base;
    if (ratio >= 3 || ratio <= 1 / 3)
      return "#" + c.map((n) => n.toString(16).padStart(2, "0")).join("");
  }
  return foreground;
}

function stackMark(icon: string | undefined, dark: boolean) {
  if (!icon || !/^[a-z0-9+/=]+$/i.test(icon)) return;
  let svg = atob(icon);
  // Cached profiles may still contain the complete white badge. Keep its inner mark only.
  if (svg.includes('role="img"')) {
    const mark = svg.match(
      /<svg x="8" [^>]*?(viewBox="[^"]+" color="[^"]+">.*?<\/svg>)/s,
    );
    if (!mark) return;
    svg =
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="128" height="128" ' +
      mark[1];
  }
  // Reverse dark monochrome marks such as CoffeeScript on dark backgrounds.
  if (dark) {
    const colors = new Set(
      Array.from(svg.matchAll(/\bfill="([^"]+)"/g), (m) => m[1]),
    );
    const [color] = colors;
    if (!colors.size) svg = svg.replace("<svg ", '<svg fill="#f8fafc" ');
    else if (
      colors.size === 1 &&
      /^#[0-9a-f]{6}$/i.test(color) &&
      darkColor(color)
    )
      svg = svg.replaceAll('fill="' + color + '"', 'fill="#f8fafc"');
  }
  return btoa(svg);
}

function qrMark(login: string, x: number, y: number, side: number) {
  const code = qrcode(0, "M");
  code.addData("https://github.com/" + login);
  code.make();
  const n = code.getModuleCount();
  let path = "";
  for (let row = 0; row < n; row++)
    for (let col = 0; col < n; col++)
      if (code.isDark(row, col)) path += "M" + col + " " + row + "h1v1h-1z";
  return `<svg x="${x}" y="${y}" width="${side}" height="${side}" viewBox="-4 -4 ${n + 8} ${n + 8}"><rect x="-4" y="-4" width="${n + 8}" height="${n + 8}" rx="2" fill="#fff"/><path d="${path}" fill="#111" shape-rendering="crispEdges"/></svg>`;
}

export function profileCard(
  user: Account,
  index: number,
  options: Options,
  p: Painter,
  avatar: (x: number, y: number, diameter: number) => string,
): string | undefined {
  const slug = slugs[index];
  const { fg, ink, text, font, mono, star } = p;
  const w =
    options.size === "wide" ? 960 : options.size === "social" ? 640 : 600;
  const h =
    options.size === "square" ? 600 : options.size === "pair" ? 450 : 320;
  const margin = h === 600 ? 38 : 28,
    end = w - margin,
    span = end - margin,
    top = options.hideHeader ? margin : margin + 56,
    bottom = h - margin,
    mid = (top + bottom) / 2,
    height = bottom - top;
  const handle = "@" + user.name;
  const label = (
    x: number,
    y: number,
    value: string,
    size = 18,
    width = end - x,
    anchor = "start",
    color = fg,
  ) => text(x, y, value, size, 520, color, mono, 0, width, anchor);
  const title = (
    x: number,
    y: number,
    value: string,
    size = 36,
    width = end - x,
    anchor = "start",
    color = fg,
  ) => text(x, y, value, size, 740, color, font, -size * 0.028, width, anchor);
  const box = (
    x: number,
    y: number,
    width: number,
    height: number,
    opacity = 1,
    rx = 6,
    color = ink,
  ) =>
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" opacity="${opacity}" rx="${rx}" fill="${color}"/>`;
  const header = () =>
    options.hideHeader || options.minimal
      ? ""
      : avatar(margin, margin - 6, 42) +
        title(margin + 54, margin + 22, handle, 22, span - 315) +
        label(end, margin + 21, cards[index], 17, 245, "end");
  const values = () => user.contributions!.map((day) => day.count);
  const bars = (counts: number[], y: number, depth: number) => {
    const step = span / counts.length,
      peak = Math.max(1, ...counts);
    return counts
      .map((n, i) => {
        const bar = Math.max(3, (depth * n) / peak);
        return box(
          margin + i * step,
          y - bar,
          step * 0.78,
          bar,
          n === peak ? 1 : n ? 0.65 : 0.15,
          Math.min(6, step * 0.2),
        );
      })
      .join("");
  };
  const projects = user.projects;
  switch (slug) {
    case "user-tools": {
      const items: Technology[] = options.stack
        ? (user.tools ??
          options.stack.map(
            (value) =>
              projects?.languages.find((l) => l.name === value) ?? {
                name: stackName(value),
              },
          ))
        : (projects?.languages.slice(0, 6) ?? []);
      if (!items.length)
        return (
          header() +
          title(w / 2, mid, "Choose your technologies", 32, span, "middle")
        );
      const maxCols = h > 320 ? (items.length > 6 ? 4 : 3) : w > 800 ? 9 : 6;
      const rows = Math.ceil(items.length / maxCols);
      const cols = Math.ceil(items.length / rows);
      const step = Math.min(span / cols, h > 320 ? 208 : w > 800 ? 158 : 140),
        start = options.minimal ? margin : top,
        line = (bottom - start - (options.minimal ? 0 : 30)) / rows;
      const compact = line < 115;
      const offset = compact ? 19 : 26;
      const side = Math.min(
        h > 320 ? 116 : 94,
        step * 0.77,
        line - (options.labels ? offset + 12 : 12),
      );
      const bg = options.iconBg;
      const fill =
        bg === "accent"
          ? /^#[a-f0-9]{6}$/i.test(options.accent)
            ? options.accent
            : palettes[options.theme][2]
          : bg && /^[a-f0-9]{6}$/i.test(bg)
            ? "#" + bg
            : "#ffffff";
      const soft = !bg;
      const backdrop = bg === "none" || soft ? p.bg : fill;
      const dark = darkColor(backdrop);
      const foreground = dark ? "#f8fafc" : "#1c2029";
      const radius =
        side *
        (options.iconShape === "circle"
          ? 0.5
          : options.iconShape === "square"
            ? 0
            : 0.24);
      const nameSize = Math.max(
        11,
        Math.min(
          compact ? 14 : 17,
          ...items.map(({ name }) => (step - 5) / textWidth(name, 1)),
        ),
      );
      return (
        (options.minimal ? "" : header()) +
        items
          .map((item, i) => {
            const flat = item.flat && options.logoMode !== "original";
            const color =
              options.logoMode === "brand" && item.brand
                ? readableBrand(item.brand, backdrop, foreground)
                : foreground;
            const icon =
              item.png ||
              (flat
                ? btoa(atob(item.flat!).replaceAll("currentColor", color))
                : stackMark(item.icon, dark));
            const mark =
              side *
              (bg === "none"
                ? 0.85
                : options.iconShape === "circle"
                  ? 0.57
                  : 0.62) *
              (flat &&
              ["javascript", "typescript", "css", "next.js"].includes(
                item.name.toLowerCase(),
              )
                ? 0.89
                : 1);
            const row = Math.floor(i / cols),
              rowCount = Math.min(cols, items.length - row * cols);
            const x = w / 2 + ((i % cols) - (rowCount - 1) / 2) * step,
              y =
                start + line * (row + 0.5) - (options.labels ? offset / 2 : 0);
            return (
              (bg === "none"
                ? ""
                : `<rect x="${x - side / 2}" y="${y - side / 2}" width="${side}" height="${side}" rx="${radius}" fill="${soft ? fg : fill}" fill-opacity="${soft ? (dark ? 0.11 : 0.05) : 1}" stroke="${soft ? fg : "#64748b"}" stroke-opacity="${soft ? 0.12 : 0.25}"/>`) +
              (icon && /^[a-z0-9+/=]+$/i.test(icon)
                ? `<image x="${x - mark / 2}" y="${y - mark / 2}" width="${mark}" height="${mark}" href="data:image/${item.png ? "png" : "svg+xml"};base64,${icon}"/>`
                : title(
                    x,
                    y + side * 0.14,
                    Array.from(item.name).slice(0, 2).join("").toUpperCase(),
                    side * 0.4,
                    side,
                    "middle",
                    foreground,
                  )) +
              (options.labels
                ? title(
                    x,
                    y + side / 2 + offset,
                    item.name,
                    nameSize,
                    step - 5,
                    "middle",
                  )
                : "")
            );
          })
          .join("") +
        (options.minimal
          ? ""
          : label(
              margin,
              bottom,
              options.stack
                ? "github.com/" + user.name
                : "Primary languages · public projects",
              16,
            ))
      );
    }
    case "user-qr": {
      if (h > 320) {
        const side = Math.min(295, height - 112);
        const y = top + (height - side - 90) / 2;
        return (
          header() +
          qrMark(user.name, (w - side) / 2, y, side) +
          title(
            w / 2,
            y + side + 45,
            user.displayName || user.name,
            38,
            span,
            "middle",
          ) +
          label(
            w / 2,
            y + side + 81,
            "github.com/" + user.name,
            20,
            span,
            "middle",
          )
        );
      }
      const side = Math.min(258, height, span * 0.42),
        width = span - side - 24;
      return (
        header() +
        qrMark(user.name, end - side, mid - side / 2, side) +
        title(margin, mid - 18, user.displayName || user.name, 42, width) +
        label(margin, mid + 23, "github.com/" + user.name, 20, width) +
        title(
          margin,
          mid + 68,
          "Scan to view profile ↗",
          21,
          width,
          "start",
          ink,
        )
      );
    }
    case "user-terminal": {
      const step = height / 5;
      return (
        header() +
        box(margin, top, span, height, 0.75, 16, "#0c1119") +
        ["#fb7463", "#ffbe48", "#50d276"]
          .map((c, i) =>
            box(margin + 19 + 21 * i, top + step * 0.55, 12, 12, 1, 6, c),
          )
          .join("") +
        [
          "$ " + (options.title || "gh api users/" + user.name),
          options.subtitle || user.displayName || user.name,
          num(user.repos) + " repos · " + user.followers + " followers",
          "$ _",
        ]
          .map((v, i) =>
            label(
              margin + 20,
              top + step * (1.84 + i * 0.88),
              v,
              h > 320 ? 24 : 19,
              span - 40,
              "start",
              i === 0 || i === 3 ? "#86efac" : "#f5f7fa",
            ),
          )
          .join("")
      );
    }
    case "user-focus": {
      const current = projects?.recent[0]?.name;
      const lead = options.title || current || user.displayName || user.name;
      return (
        header() +
        box(margin, mid - 73, 16, 16, 1, 8) +
        label(
          margin + 28,
          mid - 59,
          options.title
            ? "CURRENT FOCUS"
            : current
              ? "LAST PUSHED PROJECT"
              : "DEVELOPER",
          17,
        ) +
        title(margin, mid + 19, lead, h > 320 ? 63 : 53, span - 96) +
        p.burst(end - 39, mid - 1, 38) +
        label(
          margin,
          mid + 68,
          options.subtitle || user.bio || "github.com/" + user.name,
          19,
        )
      );
    }
    case "user-spotlight": {
      const project = projects!.top[0];
      const big = h > 320;
      // Share of every star the account's original repositories earned.
      const share = projects!.stars
        ? Math.min(1, project.stars / projects!.stars)
        : 1;
      const count = num(project.stars),
        countSize = big ? 46 : 36,
        countX = margin + (big ? 38 : 32),
        // Taller cards keep the count under the name and list the runners-up below.
        line = big ? top + 186 : bottom - 28,
        barY = big ? line + 20 : bottom - 8,
        first = barY + 58;
      const rows = big
        ? projects!.top.slice(1, 1 + Math.floor((bottom - first) / 34) + 1)
        : [];
      const runnersUp = rows
        .map((repo, i) => {
          const y = first + i * 34;
          return (
            box(margin, y - 23, span, 1, 0.14, 0) +
            label(margin, y, "0" + (i + 2), 15) +
            label(margin + 40, y, repo.name, 17, span - 140) +
            label(end, y, num(repo.stars), 17, 90, "end") +
            star(end - textWidth(num(repo.stars), 17, mono) - 22, y - 14, 15)
          );
        })
        .join("");
      return (
        header() +
        label(margin, top + 22, "MOST STARRED REPOSITORY", 15) +
        title(margin, top + (big ? 84 : 70), project.name, big ? 58 : 44) +
        label(
          margin,
          top + (big ? 122 : 102),
          "github.com/" + user.name + "/" + project.name,
          17,
        ) +
        star(margin, line - (big ? 29 : 23), big ? 28 : 22) +
        title(countX, line, count, countSize) +
        label(
          countX + textWidth(count, countSize, font) * 0.97 + 10,
          line,
          "stars",
          19,
        ) +
        label(
          end,
          line,
          Math.round(share * 100) + "% of all " + num(projects!.stars),
          17,
          240,
          "end",
        ) +
        box(margin, barY, span, 8, 0.15, 4) +
        box(margin, barY, Math.max(8, span * share), 8, 1, 4) +
        runnersUp
      );
    }
    case "user-forks": {
      const x = end - 90;
      return (
        header() +
        title(
          margin,
          mid + 10,
          num(projects!.forks),
          h > 320 ? 100 : 80,
          span - 214,
        ) +
        title(margin, mid + 53, "forks earned", 27, span - 210) +
        `<g transform="translate(${x} ${mid})" fill="none" stroke="${ink}" stroke-width="9"><path d="M0 55V34Q0 0 -34 0T-68 -46M0 34Q0 0 34 0T68 -46"/><circle cy="70" r="15"/><circle cx="-68" cy="-61" r="15"/><circle cx="68" cy="-61" r="15"/></g>`
      );
    }
    case "user-library": {
      const original = projects!.originals,
        forked = Math.max(0, user.repos - original);
      const tiles = 40;
      return (
        header() +
        title(margin, mid - 40, num(original) + " originals", 32, span * 0.54) +
        title(end, mid - 40, num(forked) + " forks", 30, span * 0.42, "end") +
        Array.from({ length: tiles }, (_, i) =>
          box(
            margin + (i * span) / tiles,
            mid - 8,
            span / tiles - 3,
            Math.min(74, height * 0.24),
            i < Math.round((tiles * original) / Math.max(1, user.repos))
              ? 1
              : 0.2,
            3,
          ),
        ).join("") +
        label(margin, bottom, num(user.repos) + " public repositories")
      );
    }
    case "user-podium": {
      const items = projects!.top.slice(0, 3),
        width = span / items.length,
        peak = Math.max(1, items[0].stars);
      return (
        header() +
        items
          .map((item, i) => {
            const depth = 45 + (item.stars / peak) * (height - 119),
              x = margin + (i + 0.5) * width,
              y = bottom - 38 - depth;
            return (
              box(x - width * 0.45, y, width * 0.9, depth, 1 - i * 0.26, 10) +
              title(
                x,
                y - 10,
                num(item.stars) + " ★",
                21,
                width - 10,
                "middle",
              ) +
              title(
                x,
                y + depth * 0.5 + 10,
                "#" + (i + 1),
                30,
                width - 12,
                "middle",
                p.bg,
              ) +
              title(x, bottom - 4, item.name, 20, width - 10, "middle")
            );
          })
          .join("")
      );
    }
    case "user-impact":
    case "user-active-days": {
      const stars = slug === "user-impact";
      const counts = stars ? [] : values();
      const all = stars ? projects!.stars : counts.length;
      const n = stars ? projects!.top[0].stars : counts.filter(Boolean).length;
      const percent = all ? Math.round((100 * n) / all) : 0;
      const radius = Math.min(height / 2 - 15, span * 0.19),
        cx = end - radius - 12,
        width = span - radius * 2 - 48;
      const circumference = 2 * Math.PI * radius;
      const circle = `<circle cx="${cx}" cy="${mid}" r="${radius}" fill="none" stroke="${ink}" stroke-width="17"`;
      return (
        header() +
        title(
          margin,
          mid - 11,
          stars ? projects!.top[0].name : num(n) + " active days",
          38,
          width,
        ) +
        label(
          margin,
          mid + 35,
          stars
            ? num(n) + " of " + num(all) + " stars"
            : num(all) + " days tracked",
          19,
          width,
        ) +
        circle +
        ' opacity=".16"/>' +
        circle +
        ` stroke-dasharray="${all ? (circumference * n) / all : 0} ${circumference}" transform="rotate(-90 ${cx} ${mid})"/>` +
        title(cx, mid + 12, percent + "%", 36, radius * 1.65, "middle")
      );
    }
    case "user-30days":
    case "user-best-week":
    case "user-pace": {
      const counts = values();
      let chart = counts.slice(-30);
      let titleText = num(total(chart)) + " contributions",
        caption = chart.filter(Boolean).length + " active days · last 30 days";
      if (slug === "user-best-week") {
        const { start, best } = strongestWeek(counts);
        chart = counts.slice(start, start + 7);
        titleText = num(best) + " contributions";
        caption =
          date(user.contributions![start].date) +
          " – " +
          date(user.contributions![start + 6].date);
      } else if (slug === "user-pace") {
        const recent = counts.slice(-112);
        chart = Array.from({ length: 16 }, (_, i) =>
          total(recent.slice(i * 7, i * 7 + 7)),
        );
        titleText = num(Math.round(total(recent) / 16)) + " per week";
        caption = "Contributions · last 16 weeks";
      }
      return (
        header() +
        title(margin, top + 30, titleText, 35) +
        bars(chart, bottom - 37, height - 94) +
        label(margin, bottom, caption, 17)
      );
    }
    case "user-cumulative": {
      const counts = values(),
        sum = total(counts);
      let running = 0;
      const base = bottom - 38;
      const line = counts
        .map((n, i) => {
          running += n;
          return (
            (i ? "L" : "M") +
            (margin + (span * i) / Math.max(1, counts.length - 1)).toFixed(1) +
            " " +
            (base - ((height - 91) * running) / Math.max(1, sum)).toFixed(1)
          );
        })
        .join("");
      return (
        header() +
        title(margin, top + 30, num(sum) + " contributions", 35) +
        `<path d="${line}V${base}H${margin}Z" fill="${ink}" opacity=".15"/><path d="${line}" stroke="${ink}" stroke-width="4" fill="none"/>` +
        label(margin, bottom, date(user.contributions![0].date), 16) +
        label(
          end,
          bottom,
          date(user.contributions!.at(-1)!.date),
          16,
          span / 2,
          "end",
        )
      );
    }
    case "user-month-grid": {
      const months = new Map<string, number>();
      for (const d of user.contributions!) {
        const key = d.date.slice(0, 7);
        months.set(key, (months.get(key) || 0) + d.count);
      }
      const items = [...months.entries()].slice(-12),
        peak = Math.max(1, ...items.map(([, n]) => n));
      const cols = Math.min(items.length, h > 320 ? 4 : 6),
        step = span / cols,
        line = height / Math.ceil(items.length / cols);
      return (
        header() +
        items
          .map(([key, value], i) => {
            const x = margin + step * (i % cols),
              y = top + Math.floor(i / cols) * line;
            const month = new Date(key + "-01").toLocaleDateString("en-US", {
              month: "short",
              timeZone: "UTC",
            });
            return (
              box(x, y, step - 6, line - 6, 0.08 + (0.26 * value) / peak, 10) +
              label(x + 12, y + line * 0.34, month, 16, step - 20) +
              title(x + 12, y + line * 0.72, num(value), 26, step - 22)
            );
          })
          .join("")
      );
    }
  }
}
