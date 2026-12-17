import type { Painter } from "./extra";
import { city } from "./images";
import { type Account, cards, type Options, slugs } from "./model";
import { profileCard } from "./profile-cards";
import { fitLines, textWidth } from "./typography";

const format = (n: number | string) => n.toLocaleString("en-US");
const month = (date: string) =>
  new Date(date).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
export function activityStats(days: NonNullable<Account["contributions"]>) {
  let total = 0,
    active = 0,
    current = 0,
    best = 0;
  const weekdays = Array<number>(7).fill(0),
    months = new Map<string, number>();
  for (const { date, count } of days) {
    total += count;
    if (count) active++;
    current = count ? current + 1 : 0;
    best = Math.max(best, current);
    weekdays[new Date(date).getUTCDay()] += count;
    const key = date.slice(0, 7);
    months.set(key, (months.get(key) || 0) + count);
  }
  return { total, active, current, best, weekdays, months };
}

export function userArt(
  u: Account,
  k: number,
  o: Options,
  p: Painter,
  avatar: (x: number, y: number, size: number) => string,
) {
  const custom = profileCard(u, k, o, p, avatar);
  if (custom !== undefined) return custom;
  const { text, mono, font, fg, ink, burst, star } = p;
  const square = o.size === "square",
    pair = o.size === "pair",
    wide = o.size === "wide" && !o.hideHeader,
    tall = square || pair;
  const h = square ? 600 : pair ? 450 : 320,
    w =
      o.size === "social" ? 640 : o.size === "wide" && o.hideHeader ? 960 : 600;
  const inset = square ? 38 : 28,
    end = w - inset,
    span = end - inset;
  const slug = slugs[k].slice(5),
    handle = "@" + u.name;
  const top = o.hideHeader ? inset + 14 : square ? 149 : pair ? 125 : 100,
    bottom = h - inset,
    mid = (top + bottom) / 2;
  const note = (value: string) =>
    text(inset, bottom, value, tall ? 18 : 16, 500, fg, mono, 0, span);
  const rule = (y: number) =>
    `<path d="M${inset} ${y}H${end}" stroke="${fg}" opacity=".22"/>`;
  const rect = (
    x: number,
    y: number,
    width: number,
    height: number,
    opacity = 1,
    rx = 3,
  ) =>
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${rx}" fill="${ink}" opacity="${opacity}"/>`;
  const metricRow = (
    values: [string, number | string][],
    y: number,
    size = 39,
  ) =>
    values
      .map(([label, value], i) => {
        const width = span / values.length,
          x = inset + width * i;
        return (
          text(x, y, format(value), size, 750, fg, font, -1.2, width - 14) +
          text(x, y + 32, label, 18, 550, fg, font, -0.3, width - 9)
        );
      })
      .join("");
  // Tall cards list their numbers in rows so they fill the height.
  const metricList = (
    values: [string, number | string][],
    from: number,
    to: number,
  ) => {
    const step = (to - from) / values.length;
    return values
      .map(([label, value], i) => {
        const y = from + step * (i + 0.5);
        return (
          (i ? rule(from + step * i) : "") +
          text(
            inset,
            y + 8,
            label,
            square ? 24 : 21,
            550,
            fg,
            font,
            -0.3,
            span * 0.6,
          ) +
          text(
            end,
            y + 16,
            format(value),
            Math.min(square ? 54 : 46, step * 0.55),
            750,
            fg,
            font,
            -1.4,
            span * 0.4,
            "end",
          )
        );
      })
      .join("");
  };
  const days = u.contributions || [],
    stats = activityStats(days);
  const period = days.length
    ? month(days[0].date) + " – " + month(days.at(-1)!.date)
    : "";
  const headline = (title: string) =>
    text(inset, top + 14, title, square ? 35 : 28, 700, fg, font, -0.8, span);
  let rail = "";
  if (wide)
    rail =
      avatar(34, 36, 82) +
      text(32, 178, u.displayName, 32, 750, fg, font, -1, 284) +
      text(34, 218, handle, 21, 550, fg, font, 0, 280) +
      `<path d="M345 34V286" stroke="${fg}" opacity=".25"/>`;
  const wrap = (body: string) =>
    rail + `<g transform="translate(${wide ? 360 : 0} 0)">${body}</g>`;
  const label =
    slug === "stars"
      ? ""
      : text(
          end,
          square ? 74 : 50,
          cards[k],
          tall ? 19 : 17,
          650,
          fg,
          font,
          -0.4,
          245,
          "end",
        );
  const header = o.hideHeader
    ? ""
    : (wide
        ? ""
        : avatar(inset, square ? 36 : 18, square ? 58 : 44) +
          text(
            inset + (square ? 74 : 56),
            square ? 74 : 50,
            handle,
            22,
            700,
            fg,
            font,
            -0.6,
            span - 300,
          )) + label;
  const about = u.bio || "github.com/" + u.name;
  const paragraph = (
    value: string,
    y: number,
    size: number,
    maxLines: number,
  ) =>
    fitLines(value, span, size, maxLines)
      .map((line, i) =>
        text(inset, y + i * size * 1.32, line, size, 500, fg, font, 0, span),
      )
      .join("");
  if (slug === "profile") {
    const diameter = square ? 104 : pair ? 92 : 76;
    const x = wide ? inset : inset + diameter + 20;
    const divider = bottom - (tall ? 109 : 83);
    const stats =
      rule(divider) +
      metricRow(
        [
          ["Public repos", u.repos],
          ["Followers", u.followers],
          ["Following", u.following],
        ],
        bottom - 34,
        tall ? 48 : 36,
      );
    if (o.hideHeader && tall) {
      const size = square ? 38 : 34;
      const lines = fitLines(u.bio || "GitHub profile", span, size, 3);
      const from = inset + 24 + lines.length * size * 1.3;
      return (
        lines
          .map((line, i) =>
            text(
              inset,
              inset + size + i * size * 1.3,
              line,
              size,
              650,
              fg,
              font,
              -0.55,
              span,
            ),
          )
          .join("") +
        rule(from) +
        metricList(
          [
            ["Public repos", u.repos],
            ["Followers", u.followers],
            ["Following", u.following],
          ],
          from,
          bottom + 6,
        )
      );
    }
    if (o.hideHeader) {
      const size = tall ? 34 : 28;
      const lines = fitLines(
        u.bio || "GitHub profile",
        span,
        size,
        square ? 6 : pair ? 5 : 3,
      );
      const center = (inset + divider) / 2;
      return (
        lines
          .map((line, i) =>
            text(
              inset,
              center + size * 0.32 + (i - (lines.length - 1) / 2) * size * 1.3,
              line,
              size,
              650,
              fg,
              font,
              -0.55,
              span,
            ),
          )
          .join("") + stats
      );
    }
    return wrap(
      (wide ? "" : avatar(inset, inset, diameter)) +
        text(
          x,
          inset + diameter * 0.46,
          wide ? "GitHub profile" : u.displayName,
          tall ? 37 : 32,
          750,
          fg,
          font,
          -1,
          end - x,
        ) +
        text(
          x,
          inset + diameter * 0.87,
          wide ? "github.com/" + u.name : handle,
          tall ? 22 : 19,
          550,
          fg,
          font,
          -0.2,
          end - x,
        ) +
        paragraph(
          about,
          square ? 229 : pair ? 180 : 145,
          tall ? 24 : 19,
          square ? 5 : pair ? 4 : 2,
        ) +
        stats,
    );
  }
  if (slug === "banner") {
    return wrap(
      (wide ? "" : header) +
        text(
          inset,
          mid - 8,
          o.title || u.displayName,
          tall ? 66 : 55,
          750,
          fg,
          font,
          -1.8,
          span - 110,
        ) +
        burst(end - 42, mid - 31, 43) +
        paragraph(o.subtitle || about, mid + 42, tall ? 24 : 20, tall ? 3 : 2),
    );
  }
  let body = "";
  const projects = u.projects;
  if (slug === "stars") {
    const radius = square ? 109 : tall ? 96 : 82;
    const cx = end - radius - 9,
      cy = mid - 14;
    const width = span - 2 * radius - 42;
    const n = projects!.originals;
    const cluster = [
      [-0.78, -0.57, 0.23],
      [0.73, -0.7, 0.31],
      [0.9, 0.31, 0.2],
      [-0.62, 0.8, 0.28],
    ];
    body =
      text(
        inset,
        cy + 11,
        format(projects!.stars),
        tall ? 110 : 92,
        780,
        fg,
        font,
        -3,
        width,
      ) +
      text(
        inset,
        cy + 57,
        projects!.stars === 1 ? "star earned" : "stars earned",
        tall ? 35 : 30,
        650,
        fg,
        font,
        -1,
        width,
      ) +
      star(cx - radius * 0.78, cy - radius * 0.78, radius * 1.56) +
      cluster
        .map(([x, y, s]) =>
          star(
            cx + radius * (x - s / 2),
            cy + radius * (y - s / 2),
            radius * s,
          ),
        )
        .join("") +
      note(
        format(n) +
          " public " +
          (n === 1 ? "repository" : "repositories") +
          " · excludes forks",
      );
  } else if (slug === "calendar") {
    const offset = new Date(days[0].date).getUTCDay();
    const weeks = Math.ceil((days.length + offset) / 7);
    const cols = tall ? Math.ceil(weeks / 2) : weeks,
      pitch = span / cols;
    const start = top + 40,
      gap = tall ? 16 : 0;
    const step = (bottom - 44 - start - gap) / (tall ? 14 : 7);
    const max = Math.max(...days.map((d) => d.count), 1);
    body =
      headline(format(stats.total) + " contributions") +
      days
        .map(({ count }, i) => {
          const index = i + offset,
            week = Math.floor(index / 7);
          return rect(
            inset + (week % cols) * pitch,
            start +
              (index % 7) * step +
              Math.floor(week / cols) * (7 * step + gap),
            pitch - (tall ? 3 : 1.9),
            step - 2,
            count ? 0.32 + 0.68 * Math.sqrt(count / max) : 0.13,
            2,
          );
        })
        .join("") +
      note(period);
  } else if (slug === "city") {
    const complete = days
      .slice(
        0,
        days.length - ((new Date(days.at(-1)!.date).getUTCDay() + 1) % 7),
      )
      .slice(-182);
    const weeks = Array.from(
      { length: Math.floor(complete.length / 7) },
      (_, i) => complete.slice(i * 7, i * 7 + 7).map((d) => d.count),
    );
    body =
      `<g transform="translate(${(w - 600) / 2} ${(pair ? 52 : 0) - (o.hideHeader ? 32 : 0)})">${city(weeks, ink, square)}</g>` +
      (tall
        ? note(
            format(complete.reduce((a, d) => a + d.count, 0)) +
              " contributions · " +
              weeks.length +
              " weeks",
          )
        : "");
  } else if (slug === "projects" || slug === "recent" || slug === "languages") {
    const rows =
      slug === "projects"
        ? projects!.top.map((p) => [p.name, format(p.stars)])
        : slug === "recent"
          ? projects!.recent.map((p) => [p.name, p.pushed])
          : projects!.languages
              .slice(0, 5)
              .map((l) => [l.name, format(l.count)]);
    const slot = (bottom - top - 26) / rows.length;
    const detailSize = tall ? 20 : 17;
    const detailWidth = Math.ceil(
      Math.max(...rows.map(([, value]) => textWidth(value, detailSize, mono))),
    );
    const starSize = tall ? 25 : 22;
    const detailEnd = end - (slug === "projects" ? starSize + 6 : 0);
    const detailStart = detailEnd - detailWidth;
    const barWidth = detailStart - 16 - (inset + 185);
    body =
      rows
        .map(([name, value], i) => {
          const y = top + slot * (i + 0.5);
          const lang = slug === "languages";
          return (
            text(
              inset,
              y + 6,
              name,
              tall ? 24 : 19,
              600,
              fg,
              font,
              -0.3,
              lang ? 169 : detailStart - inset - 20,
            ) +
            (lang
              ? rect(inset + 185, y - 6, barWidth, 12, 0.14) +
                rect(
                  inset + 185,
                  y - 6,
                  (barWidth * projects!.languages[i].count) /
                    projects!.languages[0].count,
                  12,
                )
              : "") +
            text(
              detailEnd,
              y + 6,
              value,
              detailSize,
              550,
              fg,
              mono,
              0,
              detailWidth,
              "end",
            ) +
            (slug === "projects"
              ? star(end - starSize, y - starSize / 2, starSize)
              : "") +
            (i && !lang ? rule(y - slot / 2) : "")
          );
        })
        .join("") +
      note(
        slug === "languages"
          ? "Primary language · public repo count"
          : slug === "projects"
            ? "Public repositories by stars"
            : "Last push · public repositories",
      );
  } else if (slug === "weekdays" || slug === "months") {
    const monthly = slug === "months";
    const values = monthly ? [...stats.months.values()] : stats.weekdays;
    const labels = monthly
      ? [...stats.months.keys()].map((d) => month(d + "-01").slice(0, 3))
      : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const step = span / values.length,
      max = Math.max(...values, 1);
    body =
      headline(format(stats.total) + " contributions") +
      values
        .map((n, i) => {
          const height = ((bottom - top - 93) * n) / max,
            x = inset + i * step;
          return (
            rect(
              x + 2,
              bottom - 36 - height,
              step - 5,
              Math.max(2, height),
              n === max ? 1 : 0.52,
            ) +
            text(
              x + step / 2,
              bottom - 43 - height,
              format(n),
              14,
              600,
              fg,
              font,
              0,
              step - 2,
              "middle",
            ) +
            text(
              x + step / 2,
              bottom - 8,
              labels[i],
              15,
              550,
              fg,
              mono,
              0,
              step - 1,
              "middle",
            )
          );
        })
        .join("");
  } else if (slug === "network" || slug === "age") {
    const age = slug === "age";
    const ageDays = Math.floor(
      (Date.parse(u.updated) - Date.parse(u.joined!)) / 86400000,
    );
    body =
      text(
        inset,
        mid + 23,
        format(age ? ageDays : u.followers),
        tall ? 112 : 94,
        750,
        fg,
        font,
        -3,
        span - 165,
      ) +
      burst(end - 68, mid - 12, 65) +
      text(
        inset,
        mid + 65,
        age ? "days on GitHub" : "followers",
        27,
        600,
        fg,
        font,
        -0.6,
      ) +
      note(age ? "Joined " + u.joined : "Following " + format(u.following));
  } else {
    const streak = slug === "streak",
      recap = slug === "recap";
    const metrics: [string, number | string][] = streak
      ? [
          ["Current streak", stats.current],
          ["Best streak", stats.best],
          ["Active days", stats.active],
        ]
      : recap
        ? [
            ["Active days", stats.active],
            ["Best day", Math.max(...days.map((d) => d.count))],
            ["Best streak", stats.best],
          ]
        : [
            ["Original repos", projects!.originals],
            ["Stars earned", projects!.stars],
            ["Forks", projects!.forks],
          ];
    body =
      headline(
        streak
          ? "Days in a row"
          : recap
            ? format(stats.total) + " contributions"
            : "Open source",
      ) +
      (tall
        ? metricList(metrics, top + 50, bottom - 38)
        : o.hideHeader
          ? metricRow(metrics, mid + 14, 50)
          : metricRow(metrics, mid + 3, 39)) +
      note(recap || streak ? period : "Public repositories · excludes forks");
  }
  return wrap(header + body);
}
