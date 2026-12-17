import type { Painter } from "./extra";
import { cards, isAccount, type Options, type Source, slugs } from "./model";
import { fitLines } from "./typography";

const sum = (a: number[]) => a.reduce((n, v) => n + v, 0);
const num = (n: number) => n.toLocaleString("en-US");
const repeat = (n: number, f: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => f(i)).join("");
const dateLabel = (date: string) =>
  new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

export const visualCard = (slug: string) =>
  [
    "pulse",
    "velocity",
    "consistency",
    "busiest",
    "rhythm",
    "ticket",
    "balance",
    "spectrum",
    "reach",
    "cadence",
    "user-garden",
    "user-pass",
    "user-signature",
    "user-pulse",
    "user-consistency",
    "user-busiest",
    "user-rhythm",
    "user-split",
    "user-skyline",
  ].includes(slug);

export function collection(
  r: Source,
  k: number,
  o: Options,
  p: Painter,
  avatar: (x: number, y: number, s: number) => string,
  w: number,
  h: number,
) {
  const { fg, ink, font, mono, text, star } = p;
  const user = isAccount(r),
    slug = slugs[k].replace(/^user-/, "");
  const tall = h > 320,
    square = h === 600,
    wide = w === 960;
  const left = square || wide ? 40 : 28,
    right = w - left,
    span = right - left;
  const top = o.hideHeader ? left + 12 : square ? 152 : tall ? 115 : 95,
    bottom = h - left,
    mid = (top + bottom) / 2;
  const title = (v: string) =>
    text(left, top + 17, v, tall ? 36 : 29, 720, fg, font, -1, span);
  const note = (v: string) =>
    text(left, bottom, v, tall ? 18 : 16, 500, fg, mono, 0, span);
  const big = (v: string, x = left, y = mid + 17, width = span) =>
    text(x, y, v, tall ? 76 : 62, 760, fg, font, -2, width);
  const box = (
    x: number,
    y: number,
    width: number,
    height: number,
    a = 1,
    rx = 3,
  ) =>
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${rx}" fill="${ink}" opacity="${a}"/>`;
  const header = o.hideHeader
    ? ""
    : avatar(left, square ? 34 : 18, square ? 60 : 44) +
      text(
        left + (square ? 74 : 56),
        square ? 74 : 49,
        user ? "@" + r.name : r.name.replace("/", " / "),
        square ? 25 : 22,
        700,
        fg,
        font,
        -0.65,
        span - 303,
      ) +
      text(
        right,
        square ? 74 : 49,
        cards[k],
        18,
        600,
        fg,
        font,
        -0.4,
        220,
        "end",
      );
  const days = user ? r.contributions || [] : [];
  const weeks = user
    ? Array.from({ length: Math.ceil(days.length / 7) }, (_, i) =>
        sum(days.slice(i * 7, i * 7 + 7).map((d) => d.count)),
      )
    : r.activity.map(sum);
  const unit = user ? "contributions" : "commits";
  const max = Math.max(1, ...weeks);
  const period =
    user && days.length
      ? days[0].date + " – " + days.at(-1)!.date
      : "Last " + weeks.length + " weeks";
  switch (slug) {
    case "velocity":
    case "pulse": {
      const stars = slug === "velocity" && !user;
      const values = stars
        ? r.history
            .map((d, i) => d.value - (r.history[i - 1]?.value || 0))
            .slice(-12)
        : weeks;
      const peak = Math.max(...values, 1),
        base = bottom - 47;
      const points = values.map((v, i) => [
        left + span * (values.length === 1 ? 0.5 : i / (values.length - 1)),
        base - ((base - top - 55) * v) / peak,
      ]);
      const path = points
        .map(([x, y], i) => (i ? "L" : "M") + x + " " + y)
        .join("");
      return (
        header +
        title(num(sum(values)) + (stars ? " stars added" : " " + unit)) +
        `<defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="${ink}" stop-opacity=".36"/><stop offset="1" stop-color="${ink}" stop-opacity=".02"/></linearGradient></defs>
        <path d="${path}V${base}H${left}Z" fill="url(#area)"/>
        <path d="${path}" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>` +
        points
          .map(
            ([x, y], i) =>
              `<circle cx="${x}" cy="${y}" r="${stars ? 5 : 2.4}" fill="${ink}" opacity="${i === points.length - 1 ? 1 : 0.75}"/>`,
          )
          .join("") +
        note(
          "Weekly peak " +
            num(Math.max(...values)) +
            " · " +
            (stars ? "Last " + values.length + " weeks" : period),
        )
      );
    }
    case "rhythm": {
      const radius = Math.min(span * 0.24, (bottom - top - 10) / 2);
      const cx = right - radius,
        cy = mid - 4;
      const chart = repeat(
        weeks.length,
        (i) =>
          `<path d="M0 -${radius * 0.46}V-${radius * (0.53 + (0.47 * weeks[i]) / max)}" transform="rotate(${(360 * i) / weeks.length})" stroke="${ink}" opacity="${weeks[i] ? 1 : 0.24}" stroke-width="${Math.max(2, radius * 0.032)}" stroke-linecap="round"/>`,
      );
      return (
        header +
        big(num(sum(weeks)), left, mid - 6, span - 2 * radius - 24) +
        text(left, mid + 36, unit, 29, 600, fg, font, -0.5) +
        `<g transform="translate(${cx} ${cy})">${chart}</g>` +
        text(
          cx,
          cy + 6,
          weeks.length + "w",
          18,
          600,
          fg,
          mono,
          0,
          radius * 0.7,
          "middle",
        ) +
        text(left, bottom, period, 16, 500, fg, mono, 0, span - 2 * radius - 12)
      );
    }
    case "consistency": {
      const cols = Math.ceil(weeks.length / (square ? 4 : 2)),
        dx = span / cols;
      const rows = Math.ceil(weeks.length / cols),
        dy = (bottom - top - 94) / rows;
      return (
        header +
        title(
          weeks.filter(Boolean).length +
            " of " +
            weeks.length +
            " weeks active",
        ) +
        weeks
          .map((v, i) =>
            box(
              left + (i % cols) * dx,
              top + 48 + Math.floor(i / cols) * dy,
              dx - 4,
              dy - 5,
              v ? 1 : 0.14,
              Math.min(8, dx / 3),
            ),
          )
          .join("") +
        note(period)
      );
    }
    case "busiest": {
      const record = user
        ? days.reduce((prev, d) => (d.count > prev.count ? d : prev))
        : null;
      const peak = record?.count ?? Math.max(...weeks);
      const distribution = user
        ? days
            .slice(
              Math.max(0, days.indexOf(record!) - 6),
              days.indexOf(record!) + 1,
            )
            .map((d) => d.count)
        : r.activity[weeks.indexOf(peak)];
      const step = Math.min(39, (span * 0.44) / distribution.length),
        mx = Math.max(1, ...distribution);
      return (
        header +
        big(num(peak), left, mid - 2, span * 0.48) +
        text(left, mid + 38, unit, 28, 600) +
        distribution
          .map((v, i) => {
            const bar = ((bottom - top - 75) * v) / mx;
            return box(
              right - (distribution.length - i) * step,
              bottom - 46 - bar,
              step - 6,
              bar + 2,
              v === mx ? 1 : 0.34,
              5,
            );
          })
          .join("") +
        note(
          !peak
            ? "No " + unit + " recorded"
            : record
              ? dateLabel(record.date) +
                " · " +
                distribution.length +
                " days ending here"
              : "Week " +
                (weeks.indexOf(peak) + 1) +
                " of " +
                weeks.length +
                " · Sunday – Saturday",
        )
      );
    }
    case "split":
    case "balance": {
      const a = user
        ? sum(
            days
              .filter((d) => ![0, 6].includes(new Date(d.date).getUTCDay()))
              .map((d) => d.count),
          )
        : sum(r.changes!.map((d) => d[1]));
      const b = user
        ? sum(days.map((d) => d.count)) - a
        : -sum(r.changes!.map((d) => d[2]));
      const fraction = a / Math.max(1, a + b);
      const split = (span - 6) * fraction;
      return (
        header +
        text(left, top + 10, user ? "Weekdays" : "Lines added", 22, 600) +
        text(
          right,
          top + 10,
          user ? "Weekends" : "Lines removed",
          22,
          600,
          fg,
          font,
          0,
          span * 0.48,
          "end",
        ) +
        big(num(a), left, mid + 6, span * 0.47) +
        text(
          right,
          mid + 6,
          num(b),
          tall ? 76 : 62,
          760,
          fg,
          font,
          -2,
          span * 0.47,
          "end",
        ) +
        box(left, mid + 31, split, tall ? 34 : 22, 1, 7) +
        box(
          left + split + 6,
          mid + 31,
          span - 6 - split,
          tall ? 34 : 22,
          0.35,
          7,
        ) +
        note(
          user
            ? "Contributions · " + period
            : "Code changes · " + r.changes!.length + " weeks",
        )
      );
    }
    case "ticket":
    case "pass": {
      const label = user ? r.displayName : r.name.split("/")[1];
      const code = r.name;
      return (
        header +
        `<path d="M${right - 126} ${top - 8}V${bottom}" stroke="${fg}" stroke-dasharray="5 6" opacity=".42"/>` +
        text(
          left,
          top + 19,
          user ? "GITHUB DEVELOPER" : "GITHUB REPOSITORY",
          17,
          600,
          fg,
          mono,
          2,
          span - 150,
        ) +
        big(label, left, mid + 26, span - 157) +
        text(
          left,
          bottom,
          user
            ? num(r.repos) + " public repositories"
            : num(r.stars) + " stars / " + num(r.forks) + " forks",
          19,
          550,
          fg,
          mono,
          0,
          span - 154,
        ) +
        repeat(32, (i) =>
          box(
            right - 98 + (i % 3),
            top + (i * (bottom - top)) / 32,
            94,
            ((1 + (code.charCodeAt(i % code.length) % 4)) * (bottom - top)) /
              190,
            0.9,
            0,
          ),
        )
      );
    }
    case "garden": {
      const months = new Map<string, number>();
      for (const d of days) {
        const key = d.date.slice(0, 7);
        months.set(key, (months.get(key) || 0) + d.count);
      }
      const totals = [...months.values()],
        dx = span / totals.length,
        peak = Math.max(1, ...totals);
      return (
        header +
        title(num(sum(totals)) + " contributions") +
        totals
          .map((n, i) => {
            const x = left + dx * (i + 0.5);
            const r = Math.min(dx * 0.2, 11);
            const base = bottom - 32;
            const lowest = base - 4.2 * r;
            const y = lowest - ((lowest - top - 61) * n) / peak;
            const join = r * 1.6;
            const length = base - y - join;
            const bend = (i % 2 ? -1 : 1) * Math.min(r * 0.83, length * 0.18);
            const leaf = Math.min(length * 0.36, r * 1.35);
            // The entire flower fades together for inactive months. The
            // stalk joins the underside of a petal, clear of the center.
            return `<g transform="translate(${x} ${y})" opacity="${n ? 1 : 0.24}" fill="${ink}">
              <path d="M0 ${join}q${2 * bend} ${length / 2} 0 ${length}" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
              <path transform="translate(${bend} ${join + length / 2}) scale(${i % 2 ? leaf : -leaf} ${leaf})" d="M0 0Q.1 -.78 1 -.85Q.89 -.05 0 0"/>
              ${repeat(6, (j) => `<ellipse cy="-${r}" rx="${r * 0.63}" ry="${r}" transform="rotate(${j * 60})"/>`)}
              <circle r="${r * 0.56}" fill="${ink === fg ? p.bg : fg}"/>
            </g>`;
          })
          .join("") +
        note("Monthly totals · " + period)
      );
    }
    case "skyline": {
      const dx = w / weeks.length;
      return (
        header +
        title(num(sum(weeks)) + " contributions") +
        weeks
          .map((n, i) => {
            const height = 10 + ((h - top - 66) * n) / max;
            return (
              box(i * dx, h - height, dx - 1, height, 1, 0) +
              repeat(
                Math.floor((height - 5) / 11),
                (j) =>
                  `<rect x="${i * dx + dx * 0.23}" y="${h - 9 - j * 11}" width="${dx * 0.45}" height="4" fill="${p.bg}" opacity=".7"/>`,
              )
            );
          })
          .join("")
      );
    }
    case "signature": {
      if (!user) return "";
      const size = square ? 35 : tall ? 31 : 28;
      const lines = fitLines(
        o.title || r.bio || r.displayName,
        span - 66,
        size,
        tall ? 5 : 3,
      );
      return (
        header +
        text(left, top + 65, "“", 84, 750, ink) +
        lines
          .map((line, i) =>
            text(
              left + 62,
              mid - 10 + (i - (lines.length - 1) / 2) * size * 1.22,
              line,
              size,
              650,
              fg,
              font,
              0,
              span - 66,
            ),
          )
          .join("") +
        note("— " + (o.subtitle || r.displayName))
      );
    }
  }
  if (user) return "";
  switch (slug) {
    case "reach":
      return (
        header +
        big(num(r.dependents!), left, mid - 1, span - 223) +
        text(left, mid + 43, "dependents", 29, 600) +
        repeat(
          3,
          (i) =>
            `<circle cx="${right - 103}" cy="${mid}" r="${42 + 24 * i}" fill="none" stroke="${ink}" opacity=".45"/><circle cx="${right - 103 + Math.cos(2 * i) * (42 + 24 * i)}" cy="${mid + Math.sin(2 * i) * (42 + 24 * i)}" r="8" fill="${ink}"/>`,
        ) +
        star(right - 124, mid - 21, 42)
      );
    case "cadence": {
      const releases = r
          .releases!.filter((d) => Number.isFinite(Date.parse(d.date)))
          .sort((a, b) => a.date.localeCompare(b.date)),
        first = releases[0].date,
        last = releases.at(-1)!.date;
      const duration = Math.max(1, Date.parse(last) - Date.parse(first));
      return (
        header +
        title(
          releases.length === 1
            ? "1 recent release"
            : releases.length + " recent releases",
        ) +
        box(left, mid + 14, span, 2, 0.4) +
        releases
          .map(({ date }, i) => {
            const x =
              left +
              9 +
              ((span - 18) * (Date.parse(date) - Date.parse(first))) / duration;
            return `<circle cx="${x}" cy="${mid + 15}" r="${i === releases.length - 1 ? 9 : 6}" fill="${ink}"/>`;
          })
          .join("") +
        note(first + " – " + last)
      );
    }
    case "spectrum": {
      const languages = r.languages.filter((l) => l.percentage > 0).slice(0, 4);
      const colors = [ink, "#fa8b5c", "#8a86ee", "#e1b34a"];
      const total = sum(languages.map((l) => l.percentage));
      let x = left;
      return (
        header +
        title("Top languages by code size") +
        languages
          .map(({ name, percentage }, i) => {
            const width = (span * percentage) / total,
              at = x;
            x += width;
            const col = span / languages.length,
              tx = left + col * i;
            return (
              `<rect x="${at}" y="${top + 46}" width="${width}" height="${bottom - top - 122}" fill="${colors[i]}"/><circle cx="${tx + 6}" cy="${bottom - 33}" r="6" fill="${colors[i]}"/>` +
              text(tx + 20, bottom - 27, name, 17, 600, fg, font, 0, col - 28) +
              text(
                tx,
                bottom,
                Number(percentage.toFixed(1)) + "%",
                18,
                600,
                fg,
                mono,
                0,
                col - 10,
              )
            );
          })
          .join("")
      );
    }
    default:
      return "";
  }
}
