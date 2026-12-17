import { avatar } from "./avatar";
import { readSnapshot, writeSnapshot } from "./cache";
import example from "./example.json";
import { api, github, json, Missing, read } from "./github-request";
import { starHistory } from "./history";
import { type Details, parseRepo, type Repository } from "./model";

type Basics = { avatarUrl?: string } & Pick<
  Repository,
  "name" | "description" | "stars" | "forks"
> &
  Details;
const empty = {
  error: "Enter a public GitHub repository, like vercel/next.js.",
  status: 400,
};
async function basics(repo: string): Promise<Basics> {
  // Only load public repository pages. These also contain the separate issue and pull request counts.
  try {
    const page = await (await read(github + repo, "text/html")).text();
    const app = page.match(
      /<script[^>]*data-target="react-app.embeddedData"[^>]*>(.*?)<\/script>/s,
    );
    if (!app) throw Error();
    const {
      sidebarAbout,
      sidebarAboutData,
      codeViewLayoutRoute,
      codeViewRepoRoute,
    } = JSON.parse(app[1]).payload;
    const about = sidebarAbout || sidebarAboutData;
    const info = codeViewLayoutRoute.repo;
    if (!info.public || info.private) throw new Missing();
    if (!Number.isInteger(about.stargazerCount)) throw Error();
    const count = (tab: string) => {
      const found = page.match(
        new RegExp('"id":"' + tab + '"[^}]{0,800}?"count":(\\d+)'),
      );
      return found ? Number(found[1]) : undefined;
    };
    const commits = Number(
      codeViewRepoRoute.overview?.commitCount?.replaceAll(",", ""),
    );
    return {
      avatarUrl: info.ownerAvatar,
      name: info.ownerLogin + "/" + info.name,
      description: about.description || "",
      stars: about.stargazerCount,
      forks: about.forksCount,
      watchers: about.watcherCount,
      created: info.createdAt?.slice(0, 10),
      branch: info.defaultBranch,
      website: about.website || "",
      license: about.repo?.license?.spdxId,
      topics: about.topics?.map((t: { name: string }) => t.name),
      issues: count("issues"),
      pulls: count("pull-requests"),
      commits: Number.isFinite(commits) ? commits : undefined,
    };
  } catch (error) {
    if (error instanceof Missing) throw error;
    const r = await json(api + "repos/" + repo);
    if (r.private || r.visibility !== "public") throw new Missing();
    return {
      avatarUrl: r.owner?.avatar_url,
      name: r.full_name,
      description: r.description || "",
      stars: r.stargazers_count,
      forks: r.forks_count,
      created: r.created_at?.slice(0, 10),
      branch: r.default_branch,
      watchers: r.subscribers_count,
      license: r.license?.spdx_id,
      topics: r.topics,
      website: r.homepage || "",
    };
  }
}
async function sidebar(name: string) {
  const side = await json(github + name + "/_sidebar");
  const languages: Repository["languages"] =
    side.languages?.languages?.map(
      ({ name, percentage }: Repository["languages"][number]) => ({
        name,
        percentage,
      }),
    ) || [];
  const contributors: string[] =
    side.contributors?.contributors
      ?.map((c: { login: string }) => c.login)
      .filter(Boolean) || [];
  const portraits: (string | null)[] = await Promise.all(
    (side.contributors?.contributors || [])
      .slice(0, 12)
      .map(
        async (c: { avatarUrl: string }) =>
          (await avatar(c.avatarUrl, 56)) || null,
      ),
  );
  const release = side.releases?.latestRelease;
  return {
    languages,
    contributors,
    portraits,
    contributorCount: side.contributors?.contributorCount,
    dependents: side.usedBy?.dependentCount,
    releases: release
      ? [
          {
            name: release.name || release.path.split("/").pop(),
            date: release.publishedAt.slice(0, 10),
          },
        ]
      : [],
  };
}
async function activity(name: string) {
  const weeks: { days: number[] }[] = await json(
    github + name + "/graphs/commit-activity-data",
  ).catch(() => json(api + "repos/" + name + "/stats/commit_activity"));
  return weeks
    .slice(-52)
    .map((w) => w.days)
    .filter((days) => days.length === 7 && days.every(Number.isFinite));
}
async function recent(name: string, branch: string) {
  const data = await json(
    github + name + "/commits/" + encodeURIComponent(branch) + "/",
  );
  type Entry = {
    oid: string;
    committedDate: string;
    shortMessage: string;
    authors: { login: string; displayName: string }[];
  };
  const groups: { commits: Entry[] }[] =
    data.payload.commitsRefRoute.commitGroups;
  return groups
    .flatMap((g) => g.commits)
    .slice(0, 12)
    .map((c) => ({
      hash: c.oid.slice(0, 7),
      date: c.committedDate.slice(0, 10),
      message: c.shortMessage.slice(0, 120),
      author: c.authors[0]?.login || c.authors[0]?.displayName || "",
    }));
}
async function releases(name: string) {
  const xml = await (
    await read(github + name + "/releases.atom", "application/atom+xml")
  ).text();
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
    .map(([, part]) => ({
      name: decodeURIComponent(
        part.match(/\/releases\/tag\/([^"<\s]+)/)?.[1] || "",
      ),
      date: part.match(/<updated>([\d-]+)/)?.[1] || "",
    }))
    .filter((r) => r.name && r.date)
    .slice(0, 10);
}
async function owner(name: string) {
  const p = await json(api + "users/" + name.split("/")[0]);
  return {
    name: p.name || p.login,
    bio: p.bio || "",
    followers: p.followers,
    following: p.following,
    repos: p.public_repos,
    joined: p.created_at.slice(0, 10),
    type: p.type,
  };
}
async function load(repo: string): Promise<Repository> {
  const { avatarUrl, ...r } = await basics(repo);
  if (!parseRepo(r.name)) throw Error("Bad repository");
  const name = r.name;
  const [history, side, days, latest, refs, changes, profile, versions, photo] =
    await Promise.all([
      r.stars === 0
        ? Promise.resolve([])
        : starHistory((page) =>
            json(
              api +
                "repos/" +
                name +
                "/stargazers/history?per_page=30&page=" +
                page,
            ),
          ).catch(() => []),
      sidebar(name).catch(() => null),
      activity(name).catch(() => []),
      recent(name, r.branch || "HEAD").catch(() => []),
      json(github + name + "/branch-and-tag-count").catch(() => null),
      json(github + name + "/graphs/code-frequency-data")
        .then((rows: number[][]) =>
          rows
            .filter((row) => row.length === 3 && row.every(Number.isFinite))
            .slice(-26),
        )
        .catch(() => []),
      owner(name).catch(() => undefined),
      releases(name).catch(() => []),
      avatar(avatarUrl),
    ]);
  return {
    ...r,
    license: r.license === "NOASSERTION" ? undefined : r.license,
    ...side,
    avatar: photo,
    history,
    activity: days,
    languages: side?.languages || [],
    recent: latest,
    branches: refs?.branches,
    tags: refs?.tags,
    changes,
    profile,
    releases: versions.length ? versions : side?.releases || [],
    updated: new Date().toISOString(),
  };
}

type Result =
  { data: Repository; stale: boolean } | { error: string; status: number };
const cache = new Map<string, { until: number; response: Promise<Result> }>();
export function repository(input: string): Promise<Result> {
  const name = parseRepo(input);
  if (!name) return Promise.resolve(empty);
  const key = name.toLowerCase();
  const cached = cache.get(key);
  if (cached && cached.until > Date.now()) return cached.response;
  const response = (async (): Promise<Result> => {
    const previous = await cached?.response;
    const snapshot =
      previous && "data" in previous ? previous.data : await readSnapshot(name);
    if (snapshot && Date.now() - Date.parse(snapshot.updated) < 3600000)
      return { data: snapshot, stale: false };
    const backup = snapshot ?? (key === example.name ? example : null);
    try {
      const data = await load(name);
      const missingHistory = data.stars > 0 && !data.history.length;
      const stale = !!backup && missingHistory;
      if (stale) data.history = backup.history;
      if (backup) {
        data.profile ??= backup.profile;
        data.avatar ??= backup.avatar;
      }
      if (!missingHistory) await writeSnapshot(data);
      return { data, stale };
    } catch (error) {
      if (error instanceof Missing)
        return {
          error:
            "Repository not found. Check the name and make sure it’s public.",
          status: 404,
        };
      if (backup) return { data: backup, stale: true };
      return {
        error: "GitHub is unavailable right now. Please try again in a moment.",
        status: 503,
      };
    }
  })();
  const entry = { response, until: Date.now() + 3600000 };
  if (cache.size >= 200) cache.delete(cache.keys().next().value!);
  cache.set(key, entry);
  response.then((result) => {
    if ("error" in result) entry.until = Date.now() + 60000;
    else if (
      result.stale ||
      (!result.data.history.length && result.data.stars > 0)
    )
      entry.until = Date.now() + 300000;
    else entry.until = Date.parse(result.data.updated) + 3600000;
  });
  return response;
}
