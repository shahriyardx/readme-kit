import { technology } from "./profile-icon-svg";
import { api, github, json, read, Missing } from "./github-request";
import { readSnapshot, writeSnapshot } from "./cache";
import { avatar } from "./avatar";
import { parseUser, type Account } from "./model";

// Read the exact counts shown on the public calendar, never infer counts
// from the five GitHub heatmap colors.
export function parseContributions(html: string) {
  const counts = new Map<string, number>();
  for (const [, id, value] of html.matchAll(
    /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on /gi,
  )) {
    counts.set(
      id,
      value.toLowerCase() === "no" ? 0 : Number(value.replaceAll(",", "")),
    );
  }
  const days: NonNullable<Account["contributions"]> = [];
  for (const [cell] of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const date = cell.match(/data-date="(\d{4}-\d\d-\d\d)"/)?.[1];
    const count = counts.get(cell.match(/\bid="([^"]+)"/)?.[1] || "");
    if (
      !date ||
      !Number.isFinite(Date.parse(date)) ||
      count == null ||
      !Number.isSafeInteger(count)
    )
      return;
    days.push({ date, count });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  if (
    !days.length ||
    days.some(
      (day, i) =>
        i > 0 &&
        Date.parse(day.date) - Date.parse(days[i - 1].date) !== 86400000,
    )
  )
    return;
  return days;
}

type Project = {
  id: number;
  name: string;
  private: boolean;
  fork: boolean;
  owner: { login: string };
  language: string | null;
  pushed_at: string | null;
  stargazers_count: number;
  forks_count: number;
};
export async function publicProjects(
  login: string,
  total: number,
  fetchPage: (page: number) => Promise<Project[]>,
) {
  // Never present a partial page of results as an account total.
  if (total > 2000) return;
  const projects = new Map<number, Project>();
  for (let page = 1; page <= Math.ceil(total / 100); page++) {
    const rows = await fetchPage(page);
    for (const project of rows) {
      if (
        project.private === false &&
        project.owner.login.toLowerCase() === login.toLowerCase()
      )
        projects.set(project.id, project);
    }
  }
  if (projects.size !== total) return;
  const originals = [...projects.values()].filter((p) => !p.fork);
  return summarize(originals);
}
type Original = Pick<
  Project,
  "name" | "language" | "pushed_at" | "stargazers_count" | "forks_count"
>;
function summarize(originals: Original[]) {
  const languages = new Map<string, number>();
  for (const p of originals)
    if (p.language)
      languages.set(p.language, (languages.get(p.language) || 0) + 1);
  return {
    originals: originals.length,
    stars: originals.reduce((s, p) => s + p.stargazers_count, 0),
    forks: originals.reduce((s, p) => s + p.forks_count, 0),
    languages: [...languages]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    top: originals
      .sort((a, b) => b.stargazers_count - a.stargazers_count)
      .slice(0, 5)
      .map((p) => ({ name: p.name, stars: p.stargazers_count })),
    recent: originals
      .filter((p) => p.pushed_at)
      .sort((a, b) => b.pushed_at!.localeCompare(a.pushed_at!))
      .slice(0, 5)
      .map((p) => ({ name: p.name, pushed: p.pushed_at!.slice(0, 10) })),
  };
}

// The public repository tab also exposes exact counts when REST is unavailable.
// Accept a snapshot only when every non-fork project is present exactly once.
export async function sourceProjects(
  login: string,
  fetchPage: (page: number) => Promise<string>,
) {
  const projects = new Map<string, Original>();
  let total: number | undefined;
  for (let page = 1; page <= 20; page++) {
    const html = await fetchPage(page);
    const expected = html.match(
      /class="user-repo-search-results-summary[^"]*">\s*<strong>([\d,]+)<\/strong>\s*results?\s*for\s*<strong>source<\/strong>/,
    );
    if (!expected) return;
    const count = Number(expected[1].replaceAll(",", ""));
    if (
      !Number.isSafeInteger(count) ||
      count > 600 ||
      (total != null && count !== total)
    )
      return;
    total = count;
    for (const [row] of html.matchAll(
      /<li\b[^>]*itemprop="owns"[^>]*>[\s\S]*?<\/li>/g,
    )) {
      const link = row.match(
        /href="\/([\w-]+)\/([\w.-]+)"\s+itemprop="name codeRepository"/,
      );
      if (
        !link ||
        link[1].toLowerCase() !== login.toLowerCase() ||
        !/class="[^"]*\bpublic source\b/.test(row)
      )
        return;
      const name = link[2];
      const key = name.toLowerCase();
      if (projects.has(key)) return;
      const metric = (icon: string) => {
        const data = row.split('aria-label="' + icon + '"')[1];
        if (!data) return 0; // GitHub omits zero-count icons.
        const value = data.match(/<\/svg>\s*([\d,]+)\s*</);
        if (!value) throw new Error("Inexact public metric");
        return Number(value[1].replaceAll(",", ""));
      };
      projects.set(key, {
        name,
        language:
          row.match(/itemprop="programmingLanguage">([^<]+)</)?.[1] ?? null,
        stargazers_count: metric("star"),
        forks_count: metric("fork"),
        // "Updated" on the HTML page isn't necessarily the last push.
        pushed_at: null,
      });
    }
    if (!html.includes('rel="next"')) {
      if (projects.size === total) return summarize([...projects.values()]);
      return;
    }
  }
}

async function getProjects(login: string, total: number, useApi: boolean) {
  if (total === 0) return summarize([]);
  if (useApi) {
    const result = await publicProjects(login, total, (page) =>
      json(
        api + "users/" + login + "/repos?type=owner&per_page=100&page=" + page,
      ),
    ).catch(() => undefined);
    if (result) return result;
  }
  return sourceProjects(login, async (page) =>
    (
      await read(
        github + login + "?page=" + page + "&tab=repositories&type=source",
        "text/html",
      )
    ).text(),
  );
}

// Keep profile cards usable if GitHub's REST quota runs out. Preserve
// abbreviated public counts as labels. They aren't exact project totals.
export function publicProfile(html: string) {
  const decode = (value = "") =>
    value
      .trim()
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&");
  const login = html.match(/itemprop="additionalName">\s*([\w-]+)/)?.[1];
  const name = decode(
    html.match(/class="p-name [^"]+" itemprop="name">([^<]*)</)?.[1],
  );
  const count = (key: string) => {
    const raw = html
      .match(
        new RegExp(
          'href="[^"]*\\?tab=' +
            key +
            '">[\\s\\S]{0,3000}?<span class="text-bold [^"]+">([\\d,.]+[km]?)<',
          "i",
        ),
      )?.[1]
      .replaceAll(",", "");
    return raw && /^[0-9]+$/.test(raw) ? Number(raw) : raw;
  };
  const followers = count("followers"),
    following = count("following");
  const repos = html.match(/Repositories\s*<span title="([\d,]+)"/)?.[1];
  if (!login || !repos || followers == null || following == null)
    throw Error("Profile unavailable");
  return {
    login,
    name,
    bio: decode(html.match(/data-bio-text="([^"]+)"/)?.[1]),
    avatar_url: html.match(/itemprop="image" href="([^"]+)"/)?.[1],
    followers,
    following,
    public_repos: Number(repos.replaceAll(",", "")),
    type: "User",
  };
}

type Result =
  { data: Account; stale: boolean } | { error: string; status: number };
const cache = new Map<string, { until: number; response: Promise<Result> }>();
async function load(name: string): Promise<Result> {
  const backup = await readSnapshot<Account>(name);
  if (
    backup &&
    Date.now() - Date.parse(backup.updated) <
      (backup.projects && backup.joined ? 3600000 : 300000)
  )
    return { data: backup, stale: false };
  try {
    const info = await json(api + "users/" + name).catch(async (e) => {
      if (e instanceof Missing) throw e;
      return publicProfile(
        await (await read(github + name, "text/html")).text(),
      );
    });
    const login = parseUser(info.login);
    if (!login || !Number.isSafeInteger(info.public_repos)) throw Error();
    const [photo, contributions, projects] = await Promise.all([
      avatar(info.avatar_url, 160),
      info.type === "User"
        ? read(github + "users/" + login + "/contributions", "text/html")
            .then((r) => r.text())
            .then(parseContributions)
            .catch(() => undefined)
        : undefined,
      getProjects(login, info.public_repos, !!info.created_at).catch(
        () => undefined,
      ),
    ]);
    const partial =
      !!backup &&
      ((!info.created_at && !!backup.joined) ||
        (!projects && !!backup.projects) ||
        (!contributions && !!backup.contributions));
    const data: Account = {
      kind: "user",
      name: login,
      displayName: info.name || login,
      bio: info.bio || "",
      avatar: photo ?? backup?.avatar,
      joined: info.created_at?.slice(0, 10) ?? backup?.joined,
      updated: new Date().toISOString(),
      followers: info.followers,
      following: info.following,
      repos: info.public_repos,
      gists: info.public_gists ?? backup?.gists,
      contributions: contributions ?? backup?.contributions,
      projects: projects ?? (partial ? backup?.projects : undefined),
    };
    if (!partial) await writeSnapshot(data);
    return { data, stale: partial };
  } catch (e) {
    if (e instanceof Missing)
      return {
        error: "GitHub profile not found. Check the username.",
        status: 404,
      };
    if (backup) return { data: backup, stale: true };
    return {
      error: "Could not load this GitHub profile. Try again in a moment.",
      status: 503,
    };
  }
}
export function account(input: string): Promise<Result> {
  const name = parseUser(input)?.toLowerCase();
  if (!name)
    return Promise.resolve({
      error: "Enter a GitHub username or profile URL.",
      status: 400,
    });
  const cached = cache.get(name);
  if (cached && cached.until > Date.now()) return cached.response;
  // Attach only the six marks used in the stack card, after reading the snapshot.
  // This keeps the full icon collection out of both browser bundles and storage.
  const response = load(name).then((result) => {
    if ("data" in result && result.data.projects) {
      const projects = result.data.projects;
      projects.languages = projects.languages.map((language, i) =>
        i < 6 ? { ...language, ...technology(language.name) } : language,
      );
    }
    return result;
  });
  const entry = { until: Date.now() + 300000, response };
  if (cache.size >= 200) cache.delete(cache.keys().next().value!);
  cache.set(name, entry);
  entry.response.then((result) => {
    if ("error" in result) entry.until = Date.now() + 60000;
    else if (!result.stale && result.data.projects && result.data.joined)
      entry.until = Date.parse(result.data.updated) + 3600000;
  });
  return entry.response;
}
