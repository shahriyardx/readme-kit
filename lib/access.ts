import { slugs } from "./model";

export const project = "shahriyardx/readme-kit";
export const projectUrl = "https://github.com/" + project;
export const sponsorUrl = process.env.NEXT_PUBLIC_SPONSOR_URL;
// The same allowlist drives gallery previews, starter templates, downloads and signed URLs.
const freeDesigns = new Set<(typeof slugs)[number]>([
  "stars",
  "repository",
  "contributions",
  "languages",
  "banner",
  "stats",
  "commits",
  "pulls",
  "contributors",
  "history",
  "stars-badge",
  "forks-badge",
  "license-badge",
  "user-profile",
  "user-languages",
  "user-calendar",
  "user-banner",
  "user-followers-badge",
  "user-repos-badge",
  "user-stars",
  "user-tools",
  "user-30days",
  "user-spotlight",
]);
export const starDesigns = new Set(
  slugs.filter((slug) => !freeDesigns.has(slug)),
);
export const needsStar = (index: number) => starDesigns.has(slugs[index]);

export type Access = {
  login?: string;
  configured?: boolean;
  starred?: boolean;
  error?: string;
  signatures?: Record<string, string>;
};
