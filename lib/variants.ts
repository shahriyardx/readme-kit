import {
  type Source,
  type Options,
  type Size,
  cards,
  slugs,
  isAccount,
} from "./model";
import type { Painter } from "./extra";
import { chartData, metricData, comparisonData } from "./layout-data";
import { fitLines, textWidth } from "./typography";

type Avatar = (x: number, y: number, diameter: number) => string;
const identity = (r: Source) =>
  isAccount(r) ? "@" + r.name : r.name.replace("/", " / ");
const repeat = (n: number, f: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => f(i)).join("");
const circle = (x: number, y: number, r: number, fill: string, opacity = 1) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${opacity}"/>`;
const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  opacity = 1,
  rx = 0,
) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" opacity="${opacity}"/>`;
const rule = (d: string, c: string, width = 1, opacity = 1) =>
  `<path d="${d}" stroke="${c}" fill="none" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;

// Recompose the content with a dedicated title rail or a footer. Pick the
// closest native body geometry so type, portraits and QR codes stay proportional.
export function frame(
  r: Source,
  k: number,
  o: Options,
  p: Painter,
  avatar: Avatar,
  w: number,
  h: number,
  render: (size: Size) => string,
) {
  const { fg, ink, font, text } = p;
  const show = !o.hideHeader && !o.minimal;
  const subject = identity(r),
    title = cards[k];
  let x = 0,
    y = 0,
    width = w,
    height = h,
    heading = "";
  if (o.layout === "byline") {
    const footer = show ? 66 : 52;
    height -= footer;
    heading =
      rule(`M26 ${height}H${w - 26}`, fg, 1.5, 0.27) +
      (show
        ? avatar(26, height + 14, 38) +
          text(76, height + 40, subject, 19, 690, fg, font, -0.4, w - 362)
        : box(26, height + 22, 48, 6, ink, 1, 3)) +
      text(
        w - 26,
        height + footer / 2 + 6,
        title,
        18,
        600,
        fg,
        font,
        -0.25,
        246,
        "end",
      );
  } else if (h > 320) {
    y = show ? 116 : 86;
    height -= y;
    heading =
      box(0, 0, w, y, ink, 0.12) +
      box(0, 0, 8, y, ink) +
      (show
        ? avatar(28, 18, 34) +
          text(74, 42, subject, 18, 650, fg, font, -0.2, w - 105)
        : "") +
      text(28, y - 22 - (show ? 0 : 8), title, 36, 760, fg, font, -1, w - 56);
  } else {
    x = Math.round(w * 0.31);
    width -= x;
    const longest = Math.max(
      ...title.split(" ").map((word) => textWidth(word, 1)),
    );
    const size = Math.min(w > 700 ? 35 : 25, Math.floor((x - 40) / longest));
    const lines = fitLines(title, x - 40, size, 4);
    heading =
      box(0, 0, x, h, ink, 0.12) +
      box(0, 0, 6, h, ink) +
      (show
        ? avatar(23, 26, 54) +
          text(23, 116, subject, 18, 650, fg, font, -0.25, x - 42)
        : box(23, 34, 44, 6, ink, 1, 3)) +
      lines
        .map((l, i) =>
          text(
            22,
            h - 34 - (lines.length - i - 1) * size * 1.18,
            l,
            size,
            760,
            fg,
            font,
            -0.7,
            x - 40,
          ),
        )
        .join("");
  }
  const ratio = width / height;
  const [size, bw, bh]: [Size, number, number] =
    ratio > 2.45
      ? ["wide", 960, 320]
      : ratio > 1.6
        ? ["landscape", 600, 320]
        : ratio > 1.15
          ? ["pair", 600, 450]
          : ["square", 600, 600];
  const scale = Math.min(width / bw, height / bh);
  return (
    heading +
    `<g transform="translate(${x + (width - bw * scale) / 2} ${y + (height - bh * scale) / 2}) scale(${scale})">${render(size)}</g>`
  );
}

export function variant(
  r: Source,
  k: number,
  o: Options,
  p: Painter,
  avatar: Avatar,
  w: number,
  h: number,
) {
  const { text, fg, ink, font, mono, star } = p;
  const slug = slugs[k],
    layout = o.layout;
  const margin = h === 600 ? 36 : 28,
    end = w - margin,
    span = end - margin;
  const top = o.hideHeader ? margin : margin + 52,
    bottom = h - margin,
    depth = bottom - top,
    mid = top + depth / 2;
  const header = o.hideHeader
    ? ""
    : avatar(margin, margin - 8, 40) +
      text(
        margin + 52,
        margin + 19,
        identity(r),
        21,
        690,
        fg,
        font,
        -0.6,
        span - 308,
      ) +
      text(end, margin + 19, cards[k], 17, 590, fg, font, -0.25, 240, "end");
  const center = (
    y: number,
    t: string,
    size: number,
    weight = 720,
    max = span,
    color = fg,
  ) =>
    text(w / 2, y, t, size, weight, color, font, -size * 0.026, max, "middle");
  const note = (v: string) =>
    text(margin, bottom, v, 16, 520, fg, mono, 0, span);
  if (layout === "circles" || layout === "diamonds") {
    const user = isAccount(r);
    const numbers = user
      ? r.contributions!.map((d) => d.count)
      : r.activity.slice(slug === "contributions" ? -26 : -52).flat();
    const offset = user ? new Date(r.contributions![0].date).getUTCDay() : 0;
    if (!numbers.length)
      return header + center(mid, "Commit activity unavailable", 24);
    const weeks = Math.ceil((offset + numbers.length) / 7),
      bands = h > 320 && weeks > 20 ? 2 : 1;
    const cols = Math.ceil(weeks / bands),
      dx = span / cols,
      dy = (depth - 59 - (bands - 1) * 14) / (bands * 7);
    const peak = Math.max(1, ...numbers),
      radius = Math.min(dx, dy) * 0.43;
    return (
      header +
      text(
        margin,
        top + 28,
        numbers.reduce((n, v) => n + v, 0).toLocaleString("en-US") +
          (user ? " contributions" : " commits"),
        31,
        740,
        fg,
        font,
        -0.8,
        span,
      ) +
      numbers
        .map((n, i) => {
          const week = Math.floor((i + offset) / 7),
            x = margin + ((week % cols) + 0.5) * dx,
            y =
              top +
              48 +
              (((i + offset) % 7) + 0.5) * dy +
              Math.floor(week / cols) * (7 * dy + 14);
          const a = n ? 0.3 + 0.7 * Math.sqrt(n / peak) : 0.14;
          return layout === "circles"
            ? circle(x, y, radius, ink, a)
            : `<path d="M${x} ${y - 0.45 * dy}l${dx * 0.45} ${dy * 0.45} -${dx * 0.45} ${dy * 0.45} -${dx * 0.45} -${dy * 0.45}Z" fill="${ink}" opacity="${a}"/>`;
        })
        .join("")
    );
  }
  if (layout === "ledger" || layout === "tiles" || layout === "bars") {
    const rows = comparisonData(r, slug);
    if (!rows.length)
      return header + center(mid, "No language data available", 24);
    const max = Math.max(1, ...rows.map((row) => row.value));
    const cols =
      h === 600
        ? Math.min(2, rows.length)
        : rows.length === 4
          ? 2
          : Math.min(3, rows.length);
    const line = depth / Math.ceil(rows.length / cols);
    const gap = Math.min(depth / rows.length, h > 320 ? 110 : 76);
    return (
      header +
      rows
        .map(({ name, value, display }, i) => {
          if (layout === "tiles") {
            const count = Math.min(
                cols,
                rows.length - Math.floor(i / cols) * cols,
              ),
              step = span / count;
            const x = margin + (i % cols) * step,
              y = top + Math.floor(i / cols) * line;
            return (
              box(x + 3, y + 3, step - 6, line - 6, ink, 0.115, 13) +
              text(
                x + 17,
                y + line / 2 - 12,
                name,
                18,
                560,
                fg,
                font,
                -0.4,
                step - 34,
              ) +
              text(
                x + 16,
                y + line / 2 + 28,
                display,
                Math.min(line * 0.33, 48),
                760,
                ink,
                font,
                -1,
                step - 32,
              )
            );
          }
          const y = mid + gap * (i - (rows.length - 1) / 2);
          if (layout === "bars") {
            const width = span * 0.41;
            return (
              text(margin, y + 6, name, 20, 600, fg, font, -0.4, span * 0.3) +
              box(margin + span * 0.32, y - 7, width, 14, ink, 0.14, 6) +
              (value
                ? box(
                    margin + span * 0.32,
                    y - 7,
                    Math.max(2, (width * value) / max),
                    14,
                    ink,
                    1,
                    6,
                  )
                : "") +
              text(
                end,
                y + 6,
                display,
                18,
                590,
                fg,
                mono,
                0,
                span * 0.24,
                "end",
              )
            );
          }
          return (
            (i ? rule(`M${margin} ${y - gap / 2}h${span}`, fg, 1, 0.22) : "") +
            text(
              margin,
              y + 6,
              String(i + 1).padStart(2, "0"),
              16,
              600,
              ink,
              mono,
            ) +
            text(
              margin + 46,
              y + 7,
              name,
              Math.min(27, gap * 0.6),
              600,
              fg,
              font,
              -0.5,
              span * 0.58,
            ) +
            text(
              end,
              y + 7,
              display,
              Math.min(28, gap * 0.64),
              735,
              fg,
              font,
              -0.6,
              span * 0.31,
              "end",
            )
          );
        })
        .join("")
    );
  }
  if (
    layout === "medal" ||
    layout === "counter" ||
    layout === "poster" ||
    layout === "orbit" ||
    layout === "ticket"
  ) {
    const [value, label, detail] = metricData(r, slug);
    const cy = mid - (detail ? 14 : 0),
      fontSize = Math.min(depth * 0.45, 135);
    const icon = (x: number, y: number, size: number) =>
      slug.includes("stars") ||
      ["milestone", "peak", "goal", "user-spotlight"].includes(slug)
        ? star(x - size / 2, y - size / 2, size)
        : p.burst(x, y, size * 0.46);
    if (layout === "poster") {
      return (
        header +
        center(cy - fontSize * 0.49, label.toUpperCase(), 19, 650, span, ink) +
        center(cy + fontSize * 0.45, value, fontSize, 800, span) +
        center(bottom, detail, 18, 540)
      );
    }
    if (layout === "counter") {
      const chars = Array.from(
        value.replace(/^(\+?[\d,]+)$/, (v) => v.replaceAll(",", "")),
      );
      const count = chars.length,
        step = Math.min(span / count, 96, depth * 0.38);
      const digits =
        count > 10
          ? center(cy + 14, value, 66)
          : chars
              .map((c, i) => {
                const x = w / 2 + step * (i - count / 2);
                return (
                  box(
                    x + 2,
                    cy - step * 0.64,
                    step - 4,
                    step * 1.2,
                    ink,
                    0.16,
                    9,
                  ) +
                  rule(`M${x + 2} ${cy}h${step - 4}`, p.bg, 2, 0.65) +
                  text(
                    x + step / 2,
                    cy + step * 0.26,
                    c,
                    step * 0.82,
                    750,
                    fg,
                    font,
                    0,
                    step - 9,
                    "middle",
                  )
                );
              })
              .join("");
      return (
        header +
        digits +
        center(bottom - 27, label, 22) +
        center(bottom, detail, 16, 500)
      );
    }
    if (layout === "medal") {
      const radius = Math.min(span * 0.2, depth * 0.37),
        cx = margin + radius + 5;
      return (
        header +
        circle(cx, cy, radius, ink, 0.11) +
        repeat(
          36,
          (i) =>
            `<path d="M${cx} ${cy - radius}v${i % 3 ? 6 : 12}" stroke="${ink}" stroke-width="3" transform="rotate(${i * 10} ${cx} ${cy})"/>`,
        ) +
        icon(cx, cy, radius * 1.23) +
        text(
          cx + radius + 28,
          cy + 10,
          value,
          fontSize,
          770,
          fg,
          font,
          -2,
          span - 2 * radius - 33,
        ) +
        text(
          cx + radius + 28,
          cy + 52,
          label,
          27,
          600,
          fg,
          font,
          -0.6,
          span - 2 * radius - 33,
        ) +
        note(detail)
      );
    }
    if (layout === "orbit") {
      const radius = Math.min(depth * 0.39, span * 0.23);
      return (
        header +
        repeat(
          3,
          (i) =>
            `<ellipse cx="${w / 2}" cy="${cy}" rx="${radius * 1.94}" ry="${radius * 0.68}" transform="rotate(${(i - 1) * 12} ${w / 2} ${cy})" fill="none" stroke="${ink}" stroke-width="1.8" opacity=".52"/>`,
        ) +
        icon(w / 2 + radius * 1.92, cy, 33) +
        icon(w / 2 - radius * 1.92, cy, 26) +
        center(cy + 5, value, radius * 0.76, 770, radius * 2.6) +
        center(cy + radius * 0.39, label, 21, 600, radius * 2.28) +
        center(bottom, detail, 17, 540)
      );
    }
    const stub = span * 0.27;
    return (
      header +
      box(margin, top, span, depth, ink, 0.1, 16) +
      `<path d="M${end - stub} ${top}v${depth}" stroke="${ink}" stroke-dasharray="5 6" opacity=".6"/>` +
      text(
        margin + 20,
        mid - 49,
        label.toUpperCase(),
        17,
        600,
        ink,
        mono,
        1,
        span - stub - 40,
      ) +
      text(
        margin + 18,
        mid + 30,
        value,
        82,
        780,
        fg,
        font,
        -2,
        span - stub - 38,
      ) +
      text(
        margin + 20,
        mid + 72,
        detail,
        16,
        540,
        fg,
        font,
        -0.2,
        span - stub - 40,
      ) +
      icon(end - stub / 2, mid - 24, stub * 0.54) +
      repeat(26, (i) =>
        box(
          end - stub * 0.85 + i * stub * 0.027,
          mid + 40,
          i % 3 ? 1.5 : 3,
          29,
          fg,
          0.68,
        ),
      )
    );
  }
  return header + chart(r, slug, o, p, margin, top, span, depth);
}
function chart(
  r: Source,
  slug: string,
  o: Options,
  p: Painter,
  left: number,
  top: number,
  width: number,
  height: number,
) {
  const { text, fg, ink, font, mono, star } = p;
  const { value, unit, caption, labels, values, cumulative } = chartData(
    r,
    slug,
  );
  const layout = o.layout,
    right = left + width,
    bottom = top + height,
    tall = height > 305;
  const show = slug !== "stars" || o.labels;
  const stars = slug === "stars";
  const split = layout === "spark" && !tall;
  const padding = split ? width * 0.38 : 0;
  const x = left + padding,
    span = width - padding,
    y = top + (split ? 14 : tall ? 95 : 62);
  const base = bottom - (show ? 35 : 6),
    depth = base - y;
  const mid = top + height / 2;
  const title = split
    ? text(left, mid - 4, value, 62, 760, fg, font, -2, padding - 22) +
      (show
        ? text(left, mid + 34, unit, 22, 600, fg, font, -0.55, padding - 22)
        : "")
    : (stars ? star(left, top + 3, 34) : "") +
      text(
        left + (stars ? 44 : 0),
        top + (tall ? 47 : 33),
        value + (show ? " " + unit : ""),
        tall ? 47 : 36,
        740,
        fg,
        font,
        -1,
        width - 45,
      );
  if (!values.length || (stars && !values.at(-1))) {
    return (
      title +
      text(
        x,
        split ? mid + 7 : y + depth / 2,
        stars && value === "0"
          ? "No stars yet"
          : "No historical data available",
        22,
        570,
        fg,
        font,
        -0.5,
        span,
      )
    );
  }
  // Aggregate only as needed for legible marks. Totals use the last
  // observation of each interval. Activity uses sums, preserving every event.
  const continuous = ["steps", "spark", "ribbon"].includes(layout!);
  const count = continuous
    ? values.length
    : Math.min(
        values.length,
        Math.floor(
          span / (layout === "matrix" ? 10 : layout === "pins" ? 13 : 8),
        ),
      );
  const data = Array.from({ length: count }, (_, i) => {
    const start = Math.floor((i * values.length) / count),
      stop = Math.floor(((i + 1) * values.length) / count);
    return cumulative
      ? values[stop - 1]
      : values.slice(start, stop).reduce((n, v) => n + v, 0);
  });
  const max = Math.max(...data, 1),
    pitch = span / count;
  let body = "";
  if (continuous) {
    const path = data
      .map((v, i) => {
        const px =
          x +
          span *
            (cumulative || count === 1 ? (i + 1) / count : i / (count - 1));
        const py = base - (depth * v) / max;
        return !i && !cumulative && count > 1
          ? `M${px} ${py}`
          : layout === "steps"
            ? `H${px.toFixed(2)}V${py.toFixed(2)}`
            : `L${px.toFixed(2)} ${py.toFixed(2)}`;
      })
      .join("");
    const trace = (cumulative || count === 1 ? `M${x} ${base}` : "") + path;
    const marker = base - (depth * data.at(-1)!) / max;
    if (layout === "ribbon") {
      body = repeat(
        5,
        (i) =>
          `<g transform="translate(0 ${base}) scale(1 ${1 - (i + 1) * 0.09}) translate(0 ${-base})">${rule(trace, ink, 2, 0.58 - i * 0.095)}</g>`,
      );
    } else if (layout === "steps") {
      body =
        repeat(4, (i) =>
          rule(`M${x} ${base - (i * depth) / 3}h${span}`, fg, 1, 0.14),
        ) + `<path d="${trace}V${base}H${x}Z" fill="${ink}" opacity=".13"/>`;
    } else {
      body = `<defs><linearGradient id="spark" x2="0" y2="1"><stop stop-color="${ink}" stop-opacity=".34"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></linearGradient></defs><path d="${trace}V${base}H${x}Z" fill="url(#spark)"/>`;
    }
    body +=
      rule(trace, ink, 4) +
      circle(right, marker, 11, ink, 0.22) +
      circle(right, marker, 5, ink);
  } else {
    body = data
      .map((v, i) => {
        const cx = x + (i + 0.5) * pitch,
          length = (v / max) * depth,
          opacity = v === max ? 1 : v ? 0.76 : 0.17;
        if (layout === "wave") {
          const cy = (base + y) / 2;
          return rule(
            `M${cx} ${cy - length / 2}v${Math.max(length, 1)}`,
            ink,
            Math.min(pitch * 0.6, 12),
            opacity,
          );
        }
        if (layout === "pins") {
          return (
            rule(`M${cx} ${base}v-${length}`, ink, 2, 0.52) +
            circle(cx, base - length, Math.min(5, pitch * 0.33), ink, opacity)
          );
        }
        if (layout === "matrix") {
          const rows = Math.max(4, Math.floor(depth / 11)),
            dy = depth / rows;
          return repeat(rows, (j) =>
            circle(
              cx,
              base - dy * (j + 0.5),
              Math.min(pitch, dy) * 0.39,
              ink,
              j < Math.ceil((v / max) * rows) ? opacity : 0.12,
            ),
          );
        }
        const bar = Math.min(58, pitch * 0.77);
        return box(
          cx - bar / 2,
          base - Math.max(2, length),
          bar,
          Math.max(2, length),
          ink,
          opacity,
          Math.min(5, bar * 0.25),
        );
      })
      .join("");
  }
  if (show) {
    if (caption) body += text(x, bottom, caption, 16, 510, fg, mono, 0, span);
    else if (labels.length) {
      const n = Math.min(
        labels.length,
        Math.max(2, Math.floor(span / (labels[0].length > 7 ? 140 : 60))),
      );
      body += repeat(n, (i) => {
        const pos = n === 1 ? 0 : i / (n - 1);
        return text(
          x + pos * span,
          bottom,
          labels[Math.round(pos * (labels.length - 1))],
          14,
          510,
          fg,
          mono,
          0,
          Math.min(span, 108),
          i === 0 ? "start" : i === n - 1 ? "end" : "middle",
        );
      });
    }
  }
  return title + body;
}
