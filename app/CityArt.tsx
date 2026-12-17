import { memo } from "react";

// Back-to-front diagonals keep every column's top above its two faces.
const blocks = [
  "0001102000",
  "0012010300",
  "0103501210",
  "0124203140",
  "0002315011",
  "1001023200",
  "0100200010",
];
const colors = [
  ["#fffef9", "#fbead9", "#f4dbc6"],
  ["#ffdaab", "#ffc385", "#ffa270"],
  ["#ffb063", "#ff9246", "#ff692a"],
  ["#ff893d", "#ff6623", "#f34b12"],
  ["#ff7034", "#ff5217", "#dc3610"],
  ["#ff682a", "#ff5218", "#ce3208"],
];
const glints = [
  [97, 97, 9],
  [401, 226, 6],
  [381, 68, 7],
  [130, 241, 5],
  [332, 29, 4],
  [43, 152, 4],
  [454, 139, 6],
];
const height = [5, 12, 23, 39, 57, 85];
export const CityArt = memo(function CityArt() {
  return (
    <svg
      className="cityArt"
      aria-hidden="true"
      viewBox="0 0 520 300"
      fill="none"
    >
      <defs>
        <pattern
          id="graph"
          patternUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="40"
          height="20"
        >
          <path
            d="M0 0L40 20M0 20L40 0"
            stroke="currentColor"
            strokeOpacity=".14"
            strokeWidth=".8"
          />
        </pattern>
        <radialGradient id="edge">
          <stop offset=".4" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="fade">
          <ellipse cx="277" cy="159" rx="352" ry="224" fill="url(#edge)" />
        </mask>
        <filter id="soft">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <path d="M-100 -50H650V370H-100Z" fill="url(#graph)" mask="url(#fade)" />
      <g stroke="currentColor" strokeLinejoin="round">
        <path
          strokeDasharray="4 5"
          d="m173 154-64 32-48-24m283 36 51-25 56 28 38-19M290 96l57-29-55-27"
        />
        <path
          d="M60 160v4m389 36v4m-157-164v4"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M87 166 226 97 428 197 288 267Z"
        fill="#ca501b"
        opacity=".25"
        filter="url(#soft)"
      />
      <g
        stroke="#a34516"
        strokeOpacity=".65"
        strokeWidth=".8"
        strokeLinejoin="round"
      >
        {blocks.flatMap((row, j) =>
          [...row].map((v, i) => {
            const h = height[+v],
              [top, left, right] = colors[+v];
            return (
              <g
                key={i + "-" + j}
                transform={`translate(${228 + (i - j) * 20} ${96 + (i + j) * 10})`}
              >
                <path fill={left} d={`M-19 -${h} l19 9.5 v${h} l-19 -9.5Z`} />
                <path fill={right} d={`M19 -${h} l-19 9.5 v${h} l19 -9.5Z`} />
                <path fill={top} d={`M-19 -${h} l19 -9.5 19 9.5 -19 9.5Z`} />
                {h > 22 && (
                  <path
                    d={`M-17 -${h}l17 8.5 17 -8.5 M0 ${10 - h}V7`}
                    stroke="#fff"
                    strokeOpacity=".65"
                  />
                )}
              </g>
            );
          }),
        )}
      </g>
      <g
        transform="translate(268 71)"
        stroke="#321c14"
        strokeWidth="2.3"
        strokeLinecap="round"
      >
        <path d="M0 1V-56" />
        <path
          d="M0 -52C16 -61 23 -39 46 -50L46 -21C23 -9 15 -32 0 -23Z"
          fill="#29221f"
          strokeLinejoin="round"
        />
        <path
          d="M21 -48 Q22 -39 31 -36Q22 -36 21 -27Q19 -36 11 -39Q19 -39 21 -48"
          stroke="none"
          fill="white"
        />
      </g>
      {glints.map(([x, y, r]) => (
        <path
          key={x}
          transform={`translate(${x} ${y}) scale(${r / 10})`}
          fill="currentColor"
          d="M0-12Q1-1 10 0Q1 1 0 12Q-1 1-10 0Q-1-1 0-12"
        />
      ))}
      <g stroke="#48240e" strokeWidth="2" strokeLinejoin="round">
        <g transform="translate(404 110) rotate(12)">
          <path
            d="M0 -28 9 -10 29 -7 30 -3 16 11 19 31 14 34 -4 24 -21 33 -25 30 -21 11 -34 -4 -30 -7 -11 -10 -4 -26Z"
            fill="#fa9421"
          />
          <path
            d="M0 -29 9 -10 30 -7 15 8 19 29 0 19 -19 29 -15 8 -30 -7 -9 -10Z"
            fill="#ffce49"
          />
          <path
            d="M-21 -3 -6 -5 0 -18"
            stroke="#fff4bd"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
        <g transform="translate(107 139) rotate(-14) scale(.78)">
          <path
            d="M-27 7C-41 -19 -12 -36 0 -17C19 -36 40 -11 22 10L0 30Z"
            fill="#d63a19"
          />
          <path
            d="M-24 3C-41 -22 -12 -37 1 -18C18 -38 43 -15 25 4L1 26Z"
            fill="#ff6047"
          />
          <path
            d="M-21 -10Q-20 -18 -13 -18"
            stroke="#ffdbbf"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      </g>
    </svg>
  );
});
