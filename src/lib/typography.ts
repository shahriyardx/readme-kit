export const mono = "Courier New, Liberation Mono, monospace";
export const sans = "Jakarta, Arial, sans-serif";

// Plus Jakarta Sans 700 advance widths, in hundredths of an em. SVG generation
// runs in both Node and the browser, so it can't depend on a canvas or the DOM.
// prettier-ignore
const advances = [
  18,
  37,
  50,
  92,
  65,
  105,
  79,
  31,
  38,
  38,
  54,
  66,
  36,
  60,
  38,
  51, // space through /
  71,
  40,
  60,
  61,
  65,
  62,
  60,
  56,
  63,
  60,
  38,
  40,
  66,
  66,
  66,
  58,
  93, // 0 through @
  71,
  69,
  77,
  74,
  60,
  59,
  81,
  73,
  28,
  39,
  68,
  54,
  89,
  74,
  88,
  65,
  88,
  66,
  65,
  54,
  72,
  70,
  102,
  66,
  66,
  57,
  42,
  51,
  42,
  66,
  66,
  38,
  58,
  67,
  61,
  67,
  61,
  41,
  65,
  59,
  25,
  25,
  58,
  25,
  92,
  59,
  65,
  67,
  67,
  37,
  51,
  41,
  59,
  57,
  88,
  56,
  59,
  48,
  40,
  40,
  40,
  66,
];

export const serif = "Fraunces, Georgia, serif";
// Fraunces 540, in the same units as the Jakarta table.
// prettier-ignore
const serifAdvances = [
  22, 32, 36, 66, 60, 77, 97, 17, 36, 36, 62, 56, 27, 41, 26, 50, 67, 46, 61,
  56, 62, 58, 61, 52, 61, 61, 27, 28, 52, 56, 52, 52, 91, 73, 70, 70, 79, 66,
  61, 76, 84, 40, 50, 78, 63, 92, 78, 80, 69, 80, 74, 60, 69, 75, 71, 105, 73,
  69, 64, 34, 50, 35, 48, 49, 24, 56, 60, 52, 62, 53, 39, 57, 63, 31, 31, 61,
  32, 95, 63, 59, 62, 60, 47, 48, 38, 62, 56, 83, 55, 57, 49, 40, 28, 40, 64,
];

export function textWidth(t: string, size: number, type = sans, space = 0) {
  const table = type === serif ? serifAdvances : advances;
  let width = 0;
  for (const ch of t) {
    const code = ch.charCodeAt(0);
    const units = type === mono && code < 256 ? 61 : (table[code - 32] ?? 100);
    width += size * (units / 100) + space;
  }
  return width;
}

// Reduce the font and tracking proportionally before shortening a long label.
// Do not stretch narrow characters to fill the available space.
export function fitText(
  t: string,
  size: number,
  type: string,
  space: number,
  max: number,
) {
  const width = textWidth(t, size, type, space);
  if (width <= max || !width) return { t, size, space };
  const minimum = Math.min(
    size,
    Math.max(type === mono ? 12 : 14, size * 0.34),
  );
  const scale = Math.max(minimum / size, max / width);
  size = Math.floor(size * scale * 10) / 10;
  space = Math.round(space * scale * 100) / 100;
  if (width * scale > max + 0.1) {
    let left = max - textWidth("…", size, type, space);
    let prefix = "";
    for (const ch of t) {
      left -= textWidth(ch, size, type, space);
      if (left < 0) break;
      prefix += ch;
    }
    t = prefix.trimEnd().replace(/[.,;:…]+$/, "") + "…";
  }
  return { t, size, space };
}

function wrapWords(words: string[], size: number, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (line && textWidth(next, size, sans, -1) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  lines.push(line);
  return lines;
}

export function squareHeadline(title: string) {
  const words = title.trim().split(/\s+/);
  const width = 510;
  for (const size of [50, 44, 39, 35]) {
    const lines = wrapWords(words, size, width);
    if (
      lines.length * size > 165 ||
      lines.some((l) => textWidth(l, size, sans, -1) > width)
    )
      continue;
    // Avoid a short last word sitting on a line by itself.
    if (
      lines.length > 1 &&
      textWidth(lines.at(-1)!, size, sans, -1) < width * 0.35
    )
      continue;
    return { lines, size };
  }
  const size = 31;
  const lines = wrapWords(words, size, width);
  if (lines.length > 5) lines[4] = lines[4].replace(/[.,;:]+$/, "") + "…";
  return { lines: lines.slice(0, 5), size };
}

export function excerpt(value: string, limit: number) {
  if (value.length <= limit) return value;
  const slice = value.slice(0, limit);
  const end = slice.lastIndexOf(" ");
  const words = end > limit * 0.6 ? slice.slice(0, end) : slice;
  return /[.!?]$/.test(words) ? words : words.replace(/[,;:]+$/, "") + "…";
}

// Fit a fixed-size label in its column. Preserve identifiers, punctuation and
// whole Unicode code points, reserving the ellipsis only when it is needed.
export function fitLines(
  value: string,
  width: number,
  size: number,
  maxLines = 1,
  type = sans,
) {
  let rest = value.trim().replace(/\s+/g, " ");
  const lines: string[] = [];
  while (lines.length < maxLines && rest) {
    if (textWidth(rest, size, type) <= width) {
      lines.push(rest);
      break;
    }
    const last = lines.length === maxLines - 1;
    const budget = width - (last ? textWidth("…", size, type) : 0);
    let prefix = "",
      used = 0;
    for (const ch of rest) {
      used += textWidth(ch, size, type);
      if (used > budget) break;
      prefix += ch;
    }
    if (last) {
      lines.push(prefix.trimEnd() + "…");
      break;
    }
    const split = prefix.lastIndexOf(" ");
    if (split > 0) prefix = prefix.slice(0, split);
    lines.push(prefix);
    rest = rest.slice(prefix.length).trimStart();
  }
  return lines;
}
