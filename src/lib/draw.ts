import { backdrop } from "./backdrop";
import { collection, visualCard } from "./collection";
import { editorial } from "./editorial";
import { badgeImage, extra, listCard, type Painter } from "./extra";
import { portrait } from "./images";
import { milestone } from "./layout-data";
import {
  available,
  badge,
  banner,
  cards,
  cornerRadius,
  displayTitle,
  groups,
  isAccount,
  type Options,
  palettes,
  type Source,
  sizes,
  slugs,
  themes,
} from "./model";
import {
  excerpt,
  fitText,
  mono,
  sans,
  squareHeadline,
  textWidth,
} from "./typography";
import { userArt } from "./user-art";
import { frame, variant } from "./variants";

const arr = (count: number, f: (index: number) => string) =>
  Array.from({ length: count }, (_, i) => f(i)).join("");
const compact = (n: number) =>
  new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  })
    .format(n)
    .toLowerCase();
const escapeXml = (value: string) =>
  value
    // biome-ignore lint/suspicious/noControlCharactersInRegex: strips control characters from untrusted text.
    .replace(/[\u0000-\u001f]/g, " ")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function trim(text: string, n: number) {
  return Array.from(text).length > n
    ? Array.from(text)
        .slice(0, n - 1)
        .join("")
        .trimEnd() + "…"
    : text;
}
function wrap(title: string, n: number) {
  const words = title.trim().split(/\s+/);
  let first = words.shift() || "";
  while (words.length && first.length + words[0].length < n)
    first += " " + words.shift();
  const second = words.join(" ");
  const sentence =
    second.length > n ? second.slice(0, n).match(/^(.+[.!?])(?: |$)/) : null;
  return [trim(first, n), sentence?.[1] || trim(second, n)];
}

export { milestone };
export function draw(r: Source, k: number, o: Options) {
  const s = o.theme;
  const [bg, fg, col] = palettes[s],
    a = /^#[a-f0-9]{6}$/i.test(o.accent) ? o.accent : col,
    u = "art",
    font = sans,
    square = o.size === "square",
    squareRepo = square && k === 1,
    wide = o.size === "wide",
    social = o.size === "social",
    isList = listCard(slugs[k]),
    rail = wide && isList ? 274 : 360,
    h = square ? 600 : o.size === "pair" ? 450 : 320,
    w = wide ? 960 : social ? 640 : 600,
    dimension = sizes[o.size] || sizes.landscape;
  const isEditorial = o.layout === "editorial";
  const embedded = isEditorial
    ? process.env.READMEKIT_SERIF
    : process.env.READMEKIT_FONT;
  const style = embedded
    ? `<style>@font-face{font-family:${isEditorial ? "Fraunces" : "Jakarta"};src:url(data:font/woff2;base64,${embedded}) format('woff2');font-style:normal;font-weight:200 800}</style>`
    : "";
  const ink = s === 3 ? fg : a;
  const text = (
    x: number,
    y: number,
    t: string,
    size = 17,
    weight = 500,
    color = fg,
    type = font,
    space = 0,
    max = 574 - x,
    anchor = "start",
  ) => {
    ({ t, size, space } = fitText(t, size, type, space, max));
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-size="${size}" font-weight="${weight}" font-family="${type}" letter-spacing="${space}">${escapeXml(t)}</text>`;
  };
  const star = (x: number, y: number, w: number, c = ink) =>
    `<path d="m12 2 3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1z" transform="translate(${x} ${y}) scale(${w / 24})" fill="${c}" stroke-linejoin="round" stroke="${c}"/>`;
  const burst = (x: number, y: number, r: number) =>
    `<g transform="translate(${x} ${y})">${arr(12, (i) => `<path d="M-${r * 0.18} 0L-${r * 0.1} -${r}H${r * 0.1}L${r * 0.18} 0" fill="${a}" transform="rotate(${i * 30})"/>`)}</g>`;
  const painter = { text, burst, star, bg, fg, ink, mono, font };
  if (badge(k)) return badgeImage(r, k, o, painter);
  let art = `<rect width="${w}" height="${h}" fill="${bg}"/>`;
  if (s === 3 || s >= 6) {
    const openSky =
      k === 3 ||
      k === 5 ||
      (k === 1 && !square) ||
      (k === 0 && !isAccount(r) && r.stars === 0);
    art += `<g aria-hidden="true">${backdrop(s, w, h, a, openSky)}</g>`;
  }
  if (s === 0)
    art += `<defs><radialGradient id="${u}l"><stop stop-color="${a}" stop-opacity=".15"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient></defs><ellipse cx="565" cy="0" rx="350" ry="282" fill="url(#${u}l)"/>`;
  if (s === 1 || s === 4)
    art += `<defs><pattern id="${u}p" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="${fg}" stroke-opacity=".17"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#${u}p)"/>`;
  if (
    s === 2 &&
    !o.hideHeader &&
    (!o.layout || o.layout === "classic") &&
    !squareRepo &&
    k !== 5 &&
    !isAccount(r) &&
    !visualCard(slugs[k])
  )
    art += `<path stroke="${fg}" stroke-opacity=".5" d="M${wide ? rail + 28 : social && !isList ? 48 : 28} ${square ? 100 : 72}H${w - (social && !isList ? 48 : 28)}"/>`;
  if (s === 4)
    art += arr(
      35,
      (i) =>
        `<rect x="${(i * 47) % w}" y="${(i * i * 3) % h}" width="3" height="3" fill="${fg}" opacity=".6"/>`,
    );
  const avatar = (x: number, y: number, w: number) =>
    portrait(r.avatar, x, y, w, "owner") ||
    `<circle cx="${x + w / 2}" cy="${y + w / 2}" r="${w / 2}" fill="${fg}" opacity=".15"/>` +
      text(
        x + w / 2,
        y + w * 0.68,
        r.name[0].toUpperCase(),
        w * 0.5,
        700,
        fg,
        sans,
        0,
        w,
        "middle",
      );
  const radius = cornerRadius(k, o.radius);
  const svg = (content: string) =>
    `<svg width="${dimension.width}" height="${dimension.height}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><title>${escapeXml(cards[k] + " · " + (isAccount(r) ? "@" : "") + r.name + " · " + themes[s])}</title>${style}<defs><clipPath id="card-corners"><rect width="${w}" height="${h}" rx="${radius}"/></clipPath></defs><g clip-path="url(#card-corners)">${art}${content}</g></svg>`;
  if (isEditorial) return svg(editorial(r, o, painter, avatar, w, h));
  if (o.layout === "split" || o.layout === "byline") {
    return svg(
      frame(r, k, o, painter, avatar, w, h, (size) =>
        classic(
          r,
          k,
          { ...o, layout: undefined, size, hideHeader: true },
          painter,
          avatar,
        ),
      ),
    );
  }
  if (o.layout && o.layout !== "classic" && available(r, k)) {
    const alternative = variant(r, k, o, painter, avatar, w, h);
    if (alternative) return svg(alternative);
  }
  return svg(classic(r, k, o, painter, avatar));
}

function classic(
  r: Source,
  k: number,
  o: Options,
  painter: Painter,
  avatar: (x: number, y: number, w: number) => string,
) {
  const { text, fg, ink, font, bg, burst, star } = painter;
  const s = o.theme,
    a = /^#[a-f0-9]{6}$/i.test(o.accent) ? o.accent : palettes[s][2],
    square = o.size === "square",
    squareRepo = square && k === 1,
    wide = o.size === "wide",
    pair = o.size === "pair",
    social = o.size === "social",
    isList = listCard(slugs[k]),
    rail = wide && isList ? 274 : 360,
    h = square ? 600 : pair ? 450 : 320,
    w = wide ? 960 : social ? 640 : 600,
    profile = slugs[k] === "profile",
    isCity = slugs[k] === "city",
    labels = o.labels,
    hidden = !!o.hideHeader;
  if (visualCard(slugs[k]) || isAccount(r)) {
    if (!available(r, k)) return text(28, h / 2, "Data unavailable", 25);
    return isAccount(r) && !visualCard(slugs[k])
      ? userArt(r, k, o, painter, avatar)
      : collection(r, k, o, painter, avatar, w, h);
  }
  let art = "";
  if (wide && !hidden) {
    const [user, name] = r.name.split("/");
    art +=
      `<rect x="${rail - 13}" y="34" width="1" height="252" fill="${fg}" opacity=".25"/>` +
      avatar(34, 36, 69) +
      text(34, 150, user + " /", 23, 600, fg, font, -0.6, rail - 80) +
      text(31, 205, name, 46, 800, fg, font, -1.6, rail - 72) +
      text(34, 277, groups[k].toUpperCase(), 17, 600, fg, mono, 1.5, 290);
  }
  const fullHeight =
    isList ||
    ["calendar", "snake", "skyline"].includes(slugs[k]) ||
    k === 0 ||
    square ||
    k === 2;
  // Sidebar-free wide cards center the original artwork at a larger scale.
  // Lists and star charts use the entire available width.
  const stretch = hidden && wide && !isList && k !== 0;
  const scale = stretch ? (k === 5 || slugs[k] === "skyline" ? 1 : 1.2) : 1;
  const offset =
    hidden && k !== 0 && k !== 5 && !squareRepo && slugs[k] !== "skyline"
      ? square
        ? -49
        : -34
      : 0;
  const left = wide
    ? hidden
      ? stretch
        ? (w - 600 * scale) / 2
        : 0
      : rail
    : social && !isList
      ? 20
      : 0;
  art += `<g transform="translate(${left} ${((1 - scale) * h) / 2 + offset * scale}) scale(${scale})">`;
  if (!hidden && !wide && k !== 5 && !profile && !squareRepo) {
    const tight =
      k === 0 ||
      isCity ||
      (square &&
        k >= 6 &&
        !["calendar", "snake", "skyline"].includes(slugs[k]));
    const scale = square ? 1.25 : 1;
    art +=
      avatar(27, square ? 27 : 18, 44 * scale) +
      text(
        square ? 96 : 84,
        square ? 64 : 48,
        trim(r.name.replace("/", " / "), tight ? 29 : 40),
        square ? 24 : 22,
        700,
        fg,
        sans,
        -0.65,
        tight ? 315 : 460,
      );
  }
  if (wide && !hidden && k !== 0 && k !== 5)
    art += text(
      28,
      48,
      r.website || "github.com/" + r.name,
      18,
      550,
      fg,
      font,
      -0.4,
      slugs[k] === "city" ? 365 : 524,
    );
  if (profile && !wide && !hidden)
    art += text(
      29,
      square ? 63 : 48,
      "@" + r.name.split("/")[0],
      21,
      700,
      fg,
      sans,
      -0.4,
      square ? 365 : 490,
    );
  if (isCity && !hidden)
    art += text(
      572,
      square ? 64 : 47,
      "Commit city",
      18,
      650,
      fg,
      font,
      -0.3,
      134,
      "end",
    );
  art += `<g transform="translate(0 ${pair && !fullHeight ? 46 : 0})">`;
  if (k === 0) {
    const inset = 28,
      right = (wide && hidden ? w : 600) - inset;
    if (labels && !hidden)
      art += text(
        right,
        square ? 64 : 47,
        "Star history",
        18,
        600,
        fg,
        sans,
        -0.25,
        132,
        "end",
      );
    const lift = hidden ? (square ? 104 : pair ? 70 : 56) : 0;
    if (!r.stars) {
      art +=
        star(29, h * 0.45 - 28, 58, s === 3 ? "#fff4ab" : ink) +
        text(97, h * 0.45 + 27, "0", 72, 800, fg, sans, -3) +
        text(151, h * 0.45 + 26, "stars", 35, 650, fg, sans, -1);
      if (r.created && labels)
        art += text(
          32,
          h - 42,
          "Since " +
            new Date(r.created).toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            }),
          19,
          600,
          fg,
          sans,
          -0.4,
        );
    } else {
      const count = r.stars.toLocaleString("en-US");
      art +=
        star(29, (square ? 144 : pair ? 102 : 79) - lift, square ? 48 : 32) +
        text(
          square ? 92 : 73,
          (square ? 185 : pair ? 131 : 105) - lift,
          count,
          square ? 64 : 35,
          750,
          fg,
          sans,
          -1.1,
          square ? 340 : 205,
        );
      if (labels)
        art += text(
          (square ? 104 : 83) +
            Math.min(
              square ? 340 : 205,
              textWidth(count, square ? 64 : 35, sans, -1.1),
            ),
          (square ? 184 : pair ? 129 : 103) - lift,
          r.stars === 1 ? "star" : "stars",
          17,
          500,
          fg,
          sans,
        );
    }
    const series = r.history,
      last = series.at(-1);
    if (last && last.value > 0 && r.stars > 0) {
      // Each point is the cumulative sum of GitHub’s weekly star counts.
      const chartTop = (square ? 247 : pair ? 172 : 127) - lift;
      const chartHeight = h - chartTop - (square ? 73 : pair ? 56 : 40);
      const intervals = Math.min(3, last.value);
      const ticksY = Array.from({ length: intervals + 1 }, (_, i) => {
        const value = Math.round((last.value * (intervals - i)) / intervals);
        return {
          label: compact(value),
          y: chartHeight * (1 - value / last.value),
        };
      });
      // Only reserve the width of the longest 14px monospace label and a 10px gap.
      const axisWidth = labels
        ? Math.ceil(
            Math.max(...ticksY.map((t) => t.label.length)) * 14 * 0.61,
          ) + 10
        : 0;
      const left = inset + axisWidth,
        width = right - left;
      const trace =
        "M0 " +
        chartHeight +
        series
          .map((d, i) => {
            const x = ((width * (i + 1)) / series.length).toFixed(1);
            const y = (chartHeight * (1 - d.value / last.value)).toFixed(1);
            return s === 4 ? "H" + x + "V" + y : "L" + x + " " + y;
          })
          .join("");
      if (labels) {
        for (const tick of ticksY) {
          art += text(
            left - 10,
            chartTop + tick.y + 5,
            tick.label,
            14,
            400,
            fg,
            mono,
            0,
            axisWidth - 10,
            "end",
          );
        }
        const ticks = Math.min(4, series.length),
          years =
            Number(last.date.slice(0, 4)) - Number(series[0].date.slice(0, 4));
        art += arr(ticks, (i) => {
          const fraction = ticks === 1 ? 1 : i / (ticks - 1);
          const date = series[Math.round((series.length - 1) * fraction)].date;
          return text(
            left + width * fraction,
            h - (square ? 34 : pair ? 25 : 17),
            years >= 3 ? date.slice(0, 4) : date,
            14,
            400,
            fg,
            mono,
            0,
            83,
            fraction === 0 ? "start" : fraction === 1 ? "end" : "middle",
          );
        });
      }
      art += `<g transform="translate(${left} ${chartTop})">
 <defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="${ink}" stop-opacity=".42"/><stop offset="1" stop-color="${ink}" stop-opacity=".01"/></linearGradient></defs>
 ${ticksY.map((tick) => `<path d="M0 ${tick.y}H${width}" stroke="${fg}" stroke-dasharray="4 5" opacity=".22"/>`).join("")}
 <path d="${trace}V${chartHeight}H0Z" fill="url(#fade)"/><path d="${trace}" stroke="${ink}" stroke-width="3.7" fill="none" stroke-linejoin="round"/>
 <circle cx="${width}" cy="0" r="13" fill="${ink}" opacity=".19"/><circle cx="${width}" cy="0" r="5.5" fill="${ink}"/></g>`;
    } else if (r.stars)
      art += text(30, h * 0.64, "No historical data available", 25);
  } else if (squareRepo) {
    const inset = 40,
      right = w - inset,
      headerBottom = hidden ? inset : inset + 56,
      divider = h - 108;
    if (!hidden)
      art +=
        avatar(inset, inset, 56) +
        text(
          inset + 72,
          inset + 37,
          trim(r.name.replace("/", " / "), 32),
          25,
          700,
          fg,
          font,
          -0.65,
          360,
        );
    if (s !== 3 && !hidden)
      art += arr(
        4,
        (i) =>
          `<path transform="translate(${right - 30} ${inset + 13 + i * 10})" d="M-30 0 0-14 30 0 0 14Z" fill="${bg}" stroke="${a}" stroke-width="2.5"/>`,
      );

    // Center the headline and link together between the header and the stats.
    const { lines, size } = squareHeadline(o.title || displayTitle(r));
    const leading = Math.round(size * 1.22);
    const blockHeight = (lines.length - 1) * leading + size * 0.75 + 54;
    const linkY = Math.round((headerBottom + divider + blockHeight) / 2);
    const site = r.website || "github.com/" + r.name;
    art +=
      lines
        .map((line, i) =>
          text(
            inset,
            linkY - 54 - (lines.length - 1 - i) * leading,
            line,
            size,
            700,
            fg,
            font,
            -1,
            right - inset,
          ),
        )
        .join("") +
      `<g transform="translate(${inset} ${linkY - 20})" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.5.5l4-4a5 5 0 0 0-7-7L12 5M14 11a5 5 0 0 0-7.5-.5l-4 4a5 5 0 0 0 7 7L12 19"/></g>` +
      text(
        inset + 36,
        linkY,
        trim(site, 42),
        22,
        550,
        fg,
        font,
        -0.3,
        right - inset - 36,
      );

    const row = h - 54;
    const stars = compact(r.stars) + (r.stars === 1 ? " star" : " stars");
    const forkX =
      inset +
      38 +
      Math.min(116, Math.ceil(textWidth(stars, 21, font, -0.3))) +
      30;
    art +=
      `<path d="M${inset} ${divider}H${right}" stroke="${fg}" opacity=".3" stroke-width="1.5"/>` +
      star(inset, row - 14, 28) +
      text(inset + 38, row + 8, stars, 21, 600, fg, font, -0.3, 116) +
      `<g transform="translate(${forkX} ${row - 13})" fill="none" stroke="${ink}" stroke-width="2.5"><circle cx="4" cy="4" r="3"/><circle cx="20" cy="4" r="3"/><circle cx="12" cy="22" r="3"/><path d="M4 7v2q0 4 4 4h8q4 0 4-4V7M12 13v6"/></g>` +
      text(
        forkX + 35,
        row + 8,
        compact(r.forks) + (r.forks === 1 ? " fork" : " forks"),
        21,
        600,
        fg,
        font,
        -0.3,
        116,
      ) +
      text(
        right,
        row + 8,
        trim(r.languages[0]?.name || r.license || "", 17),
        21,
        600,
        fg,
        font,
        -0.3,
        170,
        "end",
      );
  } else if (k === 1) {
    const title = o.title || displayTitle(r);
    const [one, two] = wrap(title, title.length > 37 ? 24 : 19);
    const titleSize = title.length > 37 ? 32 : 41;
    const base = 154;
    art +=
      text(
        28,
        base - (two ? 19 : 0),
        one,
        titleSize,
        700,
        fg,
        font,
        -1.3,
        388,
      ) + text(28, base + 28, two, titleSize, 700, fg, font, -1.3, 388);
    if (s !== 3)
      art += arr(
        4,
        (i) =>
          `<path transform="translate(504 ${base - 42 + i * 24})" d="M-66 0 0-32 66 0 0 32Z" fill="${bg}" stroke="${a}" stroke-width="3"/>`,
      );
    art +=
      star(28, 240, 26) +
      text(
        64,
        263,
        compact(r.stars) +
          (r.stars === 1 ? " star" : " stars") +
          " / " +
          compact(r.forks) +
          (r.forks === 1 ? " fork" : " forks"),
        22,
        500,
        fg,
        mono,
      );
  } else if (k === 2) {
    art += text(
      28,
      square ? 167 : pair ? 124 : 108,
      "Contributions",
      square ? 37 : 28,
      700,
    );
    const recent = r.activity.slice(-26),
      values = recent.flat(),
      max = Math.max(1, ...values);
    if (!values.length)
      art += text(
        28,
        square ? 230 : pair ? 182 : 160,
        "Commit activity unavailable",
        23,
      );
    else {
      const width = 546 / recent.length;
      art += values
        .map(
          (v, i) =>
            `<rect x="${28 + Math.floor(i / 7) * width}" y="${(square ? 216 : pair ? 155 : 131) + (i % 7) * (square ? 37 : pair ? 30 : 22)}" width="${width - 4}" height="${square ? 31 : pair ? 24 : 17}" rx="${s === 4 ? 0 : 3}" fill="${ink}" opacity="${v ? (0.33 + 0.67 * Math.sqrt(v / max)).toFixed(2) : ".105"}"/>`,
        )
        .join("");
    }
    if ((pair || square) && values.length)
      art += text(
        28,
        h - 44,
        values.reduce((a, b) => a + b, 0).toLocaleString("en-US") +
          " commits · Last " +
          recent.length +
          " weeks",
        20,
        600,
      );
  } else if (k === 3) {
    if (square) art += `<g transform="translate(0 116)">`;

    if (s !== 3) art += burst(488, 172, 81);
    art +=
      text(
        26,
        197,
        compact(milestone(r.stars)).toUpperCase(),
        124,
        700,
        fg,
        font,
        -6,
        355,
      ) +
      star(30, 226, 38) +
      text(80, 255, "GitHub stars", 33, 500);
    if (square)
      art += "</g>" + text(29, 535, "Thank you for the support!", 22, 600);
  } else if (k === 4) {
    art += text(28, square ? 159 : 119, "Languages", square ? 35 : 27, 600);
    const langs = r.languages.filter((l) => l.percentage > 0);
    const slots = langs.slice(0, 3);
    if (langs.length > 3)
      slots[2] = {
        name: "Other",
        percentage: langs.slice(2).reduce((n, l) => n + l.percentage, 0),
      };
    // Leave room above the chart for the header and the Paper rule.
    const centerY = square ? 172 : 184;
    const radius = square ? 88 : 82;
    let off = 0;
    if (!slots.length)
      art += text(28, square ? 222 : 171, "No language data available", 23);
    slots.forEach(({ name, percentage: num }, i) => {
      const c = [
        ink,
        s === 4 ? "#7efbd1" : s === 5 ? "#818185" : "#ff9783",
        s === 5 ? "#c4c4c4" : "#e7ad49",
      ][i];
      if (square) art += '<g transform="translate(-149 115)">';
      art +=
        `<circle cx="449" cy="${centerY}" r="${radius}" fill="none" stroke="${c}" pathLength="100" stroke-width="40" stroke-dasharray="${Math.max(0.05, num - (slots.length > 1 ? 0.6 : 0))} 100" stroke-dashoffset="-${off}" transform="rotate(-90 449 ${centerY})"/>` +
        (square ? "</g>" : "") +
        (square
          ? `<g transform="translate(${i * (544 / slots.length)} 306)">`
          : "") +
        `<circle cx="38" cy="${160 + (square ? 0 : 42 * i)}" r="7" fill="${c}"/>` +
        text(
          58,
          167 + (square ? 0 : 42 * i),
          trim(name, 16),
          square ? 17 : 22,
          500,
          fg,
          font,
          0,
          square ? 133 : 160,
        ) +
        text(
          square ? 29 : 302,
          square ? 201 : 167 + 42 * i,
          (num < 0.1 ? "<0.1" : Math.round(num * 10) / 10) + "%",
          20,
          500,
          fg,
          mono,
          0,
          square ? 128 : 76,
          square ? "start" : "end",
        );
      if (square) art += "</g>";
      off += num;
    });
  } else if (k === 5) {
    if (square) {
      if (!hidden)
        art +=
          avatar(30, 32, 67) +
          text(116, 76, r.name, 25, 700, fg, font, -1, 443);
      art += '<g transform="translate(0 128)">';
    }

    if (s === 4) {
      const pixels = [
        "00100000100",
        "00010001000",
        "00111111100",
        "01101110110",
        "11111111111",
        "10111111101",
        "10100000101",
        "00011011000",
      ];
      art += arr(88, (i) =>
        pixels[Math.floor(i / 11)][i % 11] === "1"
          ? `<rect x="${398 + (i % 11) * 15}" y="${97 + Math.floor(i / 11) * 15}" width="15" height="15" fill="${a}"/>`
          : "",
      );
    } else if (s !== 3) art += burst(473, 160, 94);
    const info = banner(r);
    art +=
      text(30, 106, o.subtitle || info.subtitle, 21, 500, fg, mono, 0, 340) +
      text(
        24,
        202,
        trim(o.title || info.title, 30),
        s === 4 ? 66 : 74,
        700,
        fg,
        font,
        -4,
        350,
      );
    if (square)
      art +=
        "</g>" + text(30, 536, excerpt(r.description || r.name, 50), 19, 550);
  } else {
    art += available(r, k)
      ? extra(r, k, o, painter)
      : text(28, fullHeight ? h / 2 + 30 : 180, "Data unavailable", 30);
  }
  art += "</g>";
  if (pair && !fullHeight)
    art +=
      `<path d="M28 376H572" stroke="${fg}" opacity=".23" stroke-width="1.5"/>` +
      text(
        28,
        419,
        slugs[k] === "license"
          ? r.website || "github.com/" + r.name
          : r.license || "github.com/" + r.name,
        17,
        600,
        fg,
        font,
        0,
        330,
      ) +
      text(
        572,
        419,
        r.languages[0]?.name || "",
        17,
        650,
        fg,
        font,
        0,
        190,
        "end",
      );
  return art + "</g>";
}
