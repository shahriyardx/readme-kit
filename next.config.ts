import type { NextConfig } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Embed the same open font in live SVGs, the canvas rasterizer and downloads.
const font = readFileSync(
  join(
    process.cwd(),
    "node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  ),
).toString("base64");
const editorialFont = readFileSync(
  join(
    process.cwd(),
    "node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2",
  ),
).toString("base64");
const config: NextConfig = {
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } } },
  serverExternalPackages: ["simple-icons"],
  output: "standalone",
  devIndicators: false,
  poweredByHeader: false,
  env: { READMEKIT_FONT: font, READMEKIT_SERIF: editorialFont },
};
export default config;
