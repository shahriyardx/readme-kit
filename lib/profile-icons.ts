// Shared by the browser editor and SVG endpoint. Artwork stays server-side.
export const iconStyles = {
  badge: "Badges",
  icons: "Icons",
  mono: "Mono",
  dark: "Dark",
  text: "Text",
};
export type IconStyle = keyof typeof iconStyles;
export const networks = {
  github: ["GitHub", "github-fill", "#191e27", "github.com"],
  linkedin: ["LinkedIn", "linkedin-box-fill", "#0a66c2", "linkedin.com"],
  x: ["X", "twitter-x-fill", "#141414", "x.com"],
  twitter: ["Twitter", "twitter-fill", "#1596e0", "twitter.com"],
  bluesky: ["Bluesky", "bluesky-fill", "#1681fc", "bsky.app"],
  instagram: ["Instagram", "instagram-fill", "#d83279", "instagram.com"],
  youtube: ["YouTube", "youtube-fill", "#f00", "youtube.com", "youtu.be"],
  discord: ["Discord", "discord-fill", "#5865f2", "discord.gg", "discord.com"],
  mastodon: ["Mastodon", "mastodon-fill", "#6364ff", "mastodon.social"],
  gitlab: ["GitLab", "gitlab-fill", "#ea5c21", "gitlab.com"],
  facebook: ["Facebook", "facebook-circle-fill", "#1877f2", "facebook.com"],
  threads: ["Threads", "threads-fill", "#121212", "threads.net", "threads.com"],
  medium: ["Medium", "medium-fill", "#151515", "medium.com"],
  telegram: ["Telegram", "telegram-fill", "#259cd6", "t.me", "telegram.me"],
  dribbble: ["Dribbble", "dribbble-fill", "#e74283", "dribbble.com"],
  behance: ["Behance", "behance-fill", "#1769ff", "behance.net"],
  spotify: ["Spotify", "spotify-fill", "#16ac52", "spotify.com"],
  tiktok: ["TikTok", "tiktok-fill", "#121212", "tiktok.com"],
  reddit: ["Reddit", "reddit-fill", "#ff4500", "reddit.com"],
  twitch: ["Twitch", "twitch-fill", "#9146ff", "twitch.tv"],
  stackoverflow: [
    "Stack Overflow",
    "stack-overflow-fill",
    "#e87921",
    "stackoverflow.com",
  ],
  codepen: ["CodePen", "codepen-fill", "#181818", "codepen.io"],
  whatsapp: ["WhatsApp", "whatsapp-fill", "#149f4a", "wa.me", "whatsapp.com"],
  email: ["Email", "mail-fill", "#de453b"],
  website: ["Website", "global-line", "#4263ce"],
} as const;
export type Network = keyof typeof networks;
export const networkKeys = Object.keys(networks) as Network[];
export function detectNetwork(value: string, label: string): Network {
  try {
    const url = new URL(value);
    if (url.protocol === "mailto:") return "email";
    const match = networkKeys.find((k) =>
      networks[k]
        .slice(3)
        .some(
          (host) => url.hostname === host || url.hostname.endsWith("." + host),
        ),
    );
    if (match) return match;
  } catch {
    /* The editor also shows a preview while a URL is being typed. */
  }
  const name = label.toLowerCase().replace(/[^a-z0-9]/g, "");
  return Object.hasOwn(networks, name) ? (name as Network) : "website";
}
export function iconPath(name: string, style: IconStyle, platform?: Network) {
  const query = new URLSearchParams({
    name: Array.from(name.trim()).slice(0, 80).join(""),
  });
  if (style !== "badge") query.set("style", style);
  return "/icons/" + (platform ?? "tech") + ".svg?" + query;
}
