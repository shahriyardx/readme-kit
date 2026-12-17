const repeat = (n: number, make: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => make(i)).join("");
// Each motif uses the actual canvas bounds, including the full-width rail.
export function backdrop(
  theme: number,
  w: number,
  h: number,
  accent: string,
  openSky = false,
) {
  const dots = repeat(
    52,
    (i) =>
      `<circle cx="${(i * 61.9) % w}" cy="${(i * i * 13.3) % h}" r="${i % 6 === 0 ? 1.6 : 0.7}" fill="white" opacity=".45"/>`,
  );
  switch (theme) {
    case 3: {
      // Leave the brightest part of the horizon in the illustration area.
      // Charts and lists use a lower-contrast glow with no sun behind the data.
      const x = w - (w > 700 ? 124 : 115);
      const horizon = h * 0.685;
      const radius = Math.min(h * 0.177, 68);
      return `<defs>
        <linearGradient id="dusk" x2="0" y2="1">
          <stop stop-color="#261639"/><stop offset=".36" stop-color="#59204b"/>
          <stop offset=".7" stop-color="#913450"/><stop offset="1" stop-color="#401c40"/>
        </linearGradient>
        <radialGradient id="haze" cx="${x / w}" cy=".69" r=".68">
          <stop stop-color="${accent}"/><stop offset=".33" stop-color="#ff7352" stop-opacity=".86"/>
          <stop offset="1" stop-color="#f54965" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="afterglow" x2="0" y2="1">
          <stop stop-color="#fff6c8"/><stop offset="1" stop-color="${accent}"/>
        </linearGradient>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#dusk)"/>
      <rect width="${w}" height="${h}" fill="url(#haze)" opacity="${openSky ? 0.97 : 0.28}"/>
      ${openSky ? `<circle cx="${x}" cy="${horizon - radius * 0.43}" r="${radius}" fill="url(#afterglow)"/>` : ""}
      <g transform="scale(${w / 600} ${h / 320})">
        <path d="M0 208 Q88 176 213 212 T420 225 Q525 202 600 218 V320H0Z" fill="#712647" opacity=".6"/>
        <path d="M0 220 C115 242 184 202 310 232 S504 252 600 221 V320H0Z" fill="#512043" opacity=".78"/>
        <path d="M0 242 C145 190 285 301 452 259 Q556 231 600 244 V320H0Z" fill="#361934"/>
        <path d="M0 272 C140 313 235 234 391 275 S534 285 600 271 V320H0Z" fill="#23142c"/>
      </g>`;
    }
    case 6:
      return `<defs>
      <linearGradient id="aurora" x1="0" x2=".8" y1="0" y2=".7">
        <stop stop-color="#56c6ff" stop-opacity="0"/><stop offset=".6" stop-color="#56c6ff" stop-opacity=".09"/><stop offset="1" stop-color="${accent}" stop-opacity=".28"/>
      </linearGradient></defs>${dots}<g transform="scale(${w / 600} ${h / 320})">
      <path d="M-40 -10 Q80 256 359 85 T650 76 V-40H-40Z" fill="url(#aurora)"/>
      <path d="M120 -20 C440 300 390 0 670 300 V-30Z" fill="url(#aurora)"/>
      ${repeat(16, (i) => `<path d="M0 ${160 + i * 7} Q210 ${-90 + i * 8} 401 ${134 - i * 2} T650 40" stroke="${accent}" fill="none" opacity=".056"/>`)}</g>`;
    case 7:
      return `<defs><pattern id="halftone" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.6" fill="${accent}"/></pattern></defs>
      <circle cx="${w - 47}" cy="20" r="154" fill="url(#halftone)" opacity=".35"/>
      <path d="M0 ${h * 0.64}L${w * 0.47} ${h}H0Z" fill="url(#halftone)" opacity=".26"/>
      <path d="M0 0H${w}" stroke="${accent}" stroke-width="14"/>`;
    case 8:
      return (
        dots +
        `<g transform="translate(${w - 74} ${h * 0.32}) rotate(-30)">
        <circle r="79" fill="${accent}" opacity=".14"/>
        ${repeat(6, (i) => `<ellipse rx="${130 + i * 24}" ry="${35 + i * 12}" fill="none" stroke="${accent}" opacity="${0.46 - i * 0.065}"/>`)}
        <circle cx="-150" cy="10" r="7" fill="${accent}" opacity=".6"/>
        <circle cx="-196" cy="44" r="3" fill="#ffd1a0"/></g>`
      );
    case 9:
      return (
        `<circle cx="${w * 0.78}" cy="${h * 0.33}" r="59" fill="white" opacity=".85"/>` +
        repeat(
          4,
          (i) =>
            `<path d="M0 ${h} ${repeat(81, (j) => `L${(j * w) / 80} ${(h * (0.54 + 0.105 * i + 0.14 * Math.sin(j * 0.12 + i * 2) + 0.026 * Math.sin(j * 1.4 + i))).toFixed(1)} `)}V${h}Z" fill="${accent}" opacity=".091"/>`,
        )
      );
    case 10:
      return [
        [w - 56, 46, 82],
        [9, h - 22, 91],
        [w - 67, h - 16, 36],
      ]
        .map(
          ([x, y, r], j) =>
            `<g transform="translate(${x} ${y}) rotate(${j * 22})">
      ${repeat(8, (i) => `<ellipse cy="-${r * 0.6}" rx="${r * 0.28}" ry="${r * 0.6}" transform="rotate(${i * 45})" fill="${accent}" opacity=".12"/>`)}
      <circle r="${r * 0.26}" fill="#ffc250" opacity=".55"/></g>`,
        )
        .join("");
    case 11:
      return `<defs><pattern id="scan" width="6" height="5" patternUnits="userSpaceOnUse"><path d="M0 .5H6" stroke="${accent}" opacity=".09"/></pattern></defs>
      <rect width="${w}" height="${h}" fill="url(#scan)"/>
      <path stroke="${accent}" stroke-width="2" fill="none" opacity=".58" d="M10 30V10H30M${w - 30} 10h20v20M10 ${h - 30}v20h20M${w - 30} ${h - 10}h20v-20"/>`;
    default:
      return "";
  }
}
