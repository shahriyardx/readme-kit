import type { Painter } from "./extra";
import { isAccount, type Options, type Source } from "./model";
import { fitLines, serif } from "./typography";

const total = (counts: number[]) => counts.reduce((sum, n) => sum + n, 0);
const fmt = (n: string | number) => n.toLocaleString("en-US");
const date = (iso?: string) =>
  iso && Number.isFinite(Date.parse(iso))
    ? new Date(iso).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";
const join = (...values: (string | undefined)[]) =>
  values.filter(Boolean).join("   ·   ");

// Use the repository's release and language metadata even when GitHub has
// no activity statistics for it. The small chart always names its data source.
export function editorial(
  r: Source,
  o: Options,
  p: Painter,
  avatar: (x: number, y: number, size: number) => string,
  w: number,
  h: number,
) {
  const { fg, ink, text } = p;
  const user = isAccount(r),
    wide = w > 700,
    tall = h > 320,
    square = h === 600;
  const margin = wide || square ? 36 : 27,
    end = w - margin,
    span = end - margin;
  const owner = user ? r.name : r.name.split("/")[0];
  const title = user
    ? o.hideHeader
      ? "GitHub profile"
      : r.displayName || r.name
    : o.title || r.name.split("/")[1];
  const description = user ? r.bio : r.description;
  const release = user ? undefined : r.releases?.[0];
  const metadata = user
    ? join(
        r.joined && "Joined " + date(r.joined),
        r.projects?.languages[0]?.name,
      )
    : join(release?.name, date(release?.date), r.languages[0]?.name, r.license);
  const stats = user
    ? [
        [fmt(r.followers), "followers"],
        [fmt(r.repos), "public repos"],
      ]
    : [
        [fmt(r.stars), r.stars === 1 ? "star" : "stars"],
        [fmt(r.forks), r.forks === 1 ? "fork" : "forks"],
      ];
  const copy = (
    x: number,
    y: number,
    t: string,
    size: number,
    max: number,
    weight = 410,
    color = fg,
    track = 0,
    anchor = "start",
  ) => text(x, y, t, size, weight, color, serif, track, max, anchor);
  const metricsWidth = tall ? span : span * 0.39,
    start = end - metricsWidth;
  const titleSize = wide || square ? 83 : tall ? 65 : 61;
  const titleY = margin + titleSize * 0.78;
  const hide = o.hideHeader;
  let art = copy(
    margin,
    titleY,
    title,
    titleSize,
    hide ? span : span * 0.62,
    385,
    fg,
    -titleSize * 0.052,
  );
  if (!hide)
    art +=
      avatar(end - 30, margin, 30) +
      copy(
        end - 41,
        margin + 21,
        "@" + owner,
        17,
        span * 0.33 - 44,
        490,
        ink,
        0,
        "end",
      );

  const divider = h - (square ? 150 : tall ? 115 : 100);
  const statsY = tall
    ? divider - (square ? 70 : 55)
    : hide
      ? wide
        ? 135
        : 127
      : wide
        ? 154
        : 143;
  const bodyWidth = tall ? span : start - margin - 30;
  const metaY = tall ? (square ? 251 : 186) : divider - 24;
  const fontSize = square ? 24 : wide ? 21 : 18;
  const lines = fitLines(
    description,
    bodyWidth,
    fontSize,
    square ? 3 : 2,
    serif,
  );
  const lineHeight = fontSize * 1.27;
  const descY =
    (titleY + metaY) / 2 +
    fontSize * 0.31 -
    ((lines.length - 1) * lineHeight) / 2;
  art += lines
    .map((line, i) =>
      copy(margin, descY + i * lineHeight, line, fontSize, bodyWidth),
    )
    .join("");
  if (metadata)
    art += copy(
      margin,
      metaY,
      metadata,
      wide || tall ? 17 : 15,
      bodyWidth,
      480,
      ink,
    );
  art += stats
    .map(([value, label], i) => {
      const width = metricsWidth / 2,
        x = start + width * i;
      return (
        copy(
          x,
          statsY,
          value,
          tall || wide ? 58 : 43,
          width - 21,
          535,
          fg,
          -1.65,
        ) +
        copy(
          x,
          statsY + (square ? 36 : 27),
          label,
          tall || wide ? 19 : 16,
          width - 5,
        )
      );
    })
    .join("");
  art += `<path d="M${margin} ${divider}H${end}" stroke="${fg}" opacity=".25"/>`;

  const days = user ? (r.contributions?.slice(-91) ?? []) : [];
  const weekly = user
    ? Array.from({ length: Math.ceil(days.length / 7) }, (_, i) =>
        total(days.slice(i * 7, i * 7 + 7).map((d) => d.count)),
      )
    : r.activity.slice(-13).map(total);
  const history = user || !r.stars ? [] : r.history;
  const chart = weekly.length ? weekly : history.map((d) => d.value);
  const facts = user
    ? join(
        r.projects && fmt(r.projects.stars) + " stars earned",
        fmt(r.following) + " following",
      )
    : join(
        r.commits != null ? fmt(r.commits) + " commits" : undefined,
        r.contributorCount != null
          ? fmt(r.contributorCount) + " contributors"
          : undefined,
      );
  const footerY = (divider + h) / 2;
  const label = weekly.length
    ? fmt(total(weekly)) +
      (user ? " contribution" : " commit") +
      (total(weekly) === 1 ? "" : "s")
    : chart.length
      ? "Star history"
      : user
        ? "Public activity"
        : "Project details";
  const detail = weekly.length
    ? user
      ? "Last " + days.length + " days"
      : weekly.length === 1
        ? "Last week"
        : "Last " + weekly.length + " weeks"
    : chart.length
      ? date(history[0].date) + " – " + date(history.at(-1)!.date)
      : user
        ? date(r.joined)
        : r.created
          ? "Created " + date(r.created)
          : r.branch || "";
  const infoWidth = chart.length ? span * 0.42 : span * 0.55;
  art +=
    copy(margin, footerY - 4, label, wide || square ? 25 : 20, infoWidth, 520) +
    copy(
      margin,
      footerY + 21,
      detail,
      wide || square ? 16 : 14,
      infoWidth,
      395,
    );
  if (chart.length) {
    const peak = Math.max(1, ...chart),
      x = margin + infoWidth + 12,
      width = end - x;
    const depth = square ? 70 : 44,
      base = footerY + depth / 2;
    if (weekly.length) {
      const step = width / chart.length;
      art += chart
        .map((v, i) => {
          const height = Math.max(2, (depth * v) / peak);
          return `<rect x="${x + i * step}" y="${base - height}" width="${step * 0.79}" height="${height}" rx="2" fill="${ink}" opacity="${v === peak ? 1 : 0.57}"/>`;
        })
        .join("");
    } else {
      const path = chart
        .map(
          (v, i) =>
            `H${(x + ((i + 1) * width) / chart.length).toFixed(1)}V${(base - (depth * v) / peak).toFixed(1)}`,
        )
        .join("");
      art += `<path d="M${x} ${base}${path}" stroke="${ink}" stroke-linejoin="round" stroke-width="2.8" fill="none"/><circle cx="${end}" cy="${base - (depth * chart.at(-1)!) / peak}" r="4" fill="${ink}"/>`;
    }
  } else
    art += copy(end, footerY + 7, facts, 21, span * 0.42, 510, ink, 0, "end");
  return art;
}
