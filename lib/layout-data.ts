import { isAccount, type Source } from "./model";
import { activityStats } from "./user-art";
import { strongestWeek } from "./profile-cards";

const sum = (values: number[]) => values.reduce((n, v) => n + v, 0);
const fmt = (n: number | string | undefined) =>
  n?.toLocaleString("en-US") ?? "—";
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const deltas = (history: { value: number }[]) =>
  history.map(({ value }, i) => value - (history[i - 1]?.value ?? 0));
export function milestone(n: number) {
  const power = 10 ** Math.floor(Math.log10(Math.max(1, n)));
  return [5, 2, 1].map((x) => x * power).find((v) => v <= n) || 0;
}
export function nextTarget(stars: number) {
  const n = 10 ** Math.floor(Math.log10(Math.max(1, stars)));
  return [n, 2 * n, 5 * n, 10 * n].find((x) => x > stars)!;
}

export function chartData(r: Source, slug: string) {
  let values: number[],
    labels: string[] = [],
    caption = "",
    unit = "",
    value: number | undefined;
  let cumulative = false;
  if (isAccount(r)) {
    const days = r.contributions ?? [];
    const counts = days.map((d) => d.count);
    unit = "contributions";
    if (slug === "user-weekdays") {
      values = activityStats(days).weekdays;
      labels = weekdays;
    } else if (slug === "user-months") {
      const months = activityStats(days).months;
      values = [...months.values()];
      labels = [...months.keys()];
    } else if (slug === "user-pace") {
      const recent = counts.slice(-112);
      values = Array.from({ length: 16 }, (_, i) =>
        sum(recent.slice(i * 7, i * 7 + 7)),
      );
      value = Math.round(sum(values) / 16);
      unit = "per week";
      caption = "Contributions · last 16 weeks";
    } else if (slug === "user-pulse" || slug === "user-skyline") {
      values = Array.from({ length: Math.ceil(days.length / 7) }, (_, i) =>
        sum(counts.slice(i * 7, i * 7 + 7)),
      );
      labels = days.filter((_, i) => i % 7 === 0).map((d) => d.date);
    } else if (slug === "user-cumulative") {
      let total = 0;
      values = counts.map((v) => (total += v));
      value = total;
      labels = days.map((d) => d.date);
      cumulative = true;
    } else {
      const start =
        slug === "user-best-week"
          ? strongestWeek(counts).start
          : counts.length - 30;
      values = counts.slice(
        start,
        start + (slug === "user-best-week" ? 7 : 30),
      );
      labels = days.slice(start, start + values.length).map((d) => d.date);
    }
  } else if (["stars", "weekly-stars", "velocity"].includes(slug)) {
    cumulative = slug === "stars";
    const length = cumulative
      ? r.history.length
      : slug === "velocity"
        ? 12
        : 52;
    values = cumulative
      ? r.history.map((v) => v.value)
      : deltas(r.history).slice(-length);
    labels = r.history.slice(-length).map((v) => v.date);
    if (cumulative) {
      value = r.stars;
      unit = r.stars === 1 ? "star" : "stars";
      if (!r.stars) values = [];
    } else unit = "stars added";
  } else {
    unit = "commits";
    if (slug === "days") {
      labels = weekdays;
      values = labels.map((_, i) => sum(r.activity.map((w) => w[i])));
    } else {
      values = r.activity.map(sum);
      if (slug === "commits") values = values.slice(-26);
      caption = "Last " + values.length + " weeks";
    }
  }
  return {
    values,
    labels,
    caption,
    unit,
    value: fmt(value ?? sum(values)),
    cumulative,
  };
}

type Metric = [value: string, label: string, detail: string];
export function metricData(r: Source, slug: string): Metric {
  const age = (date: string) =>
    fmt(
      Math.max(
        0,
        Math.floor((Date.parse(r.updated) - Date.parse(date)) / 86400000),
      ),
    );
  if (isAccount(r)) {
    const p = r.projects;
    switch (slug) {
      case "user-stars":
        return [
          fmt(p!.stars),
          p!.stars === 1 ? "star earned" : "stars earned",
          fmt(p!.originals) +
            " public " +
            (p!.originals === 1 ? "repository" : "repositories") +
            " · excludes forks",
        ];
      case "user-forks":
        return [
          fmt(p!.forks),
          "forks earned",
          fmt(p!.originals) + " original repositories",
        ];
      case "user-network":
        return [fmt(r.followers), "followers", "Following " + fmt(r.following)];
      case "user-age":
        return [age(r.joined!), "days on GitHub", "Joined " + r.joined];
      case "user-spotlight":
        return [fmt(p!.top[0].stars), "stars", p!.top[0].name];
      case "user-active-days":
        return [
          fmt(activityStats(r.contributions!).active),
          "active days",
          fmt(r.contributions!.length) + " days tracked",
        ];
      default: {
        const day = r.contributions!.reduce((a, b) =>
          a.count >= b.count ? a : b,
        );
        return [
          fmt(day.count),
          "contributions",
          day.count ? day.date : "No contributions recorded",
        ];
      }
    }
  }
  switch (slug) {
    case "goal": {
      const target = nextTarget(r.stars);
      return [
        fmt(target),
        "next star target",
        fmt(r.stars) + " stars · " + fmt(target - r.stars) + " to go",
      ];
    }
    case "milestone":
      return [
        fmt(milestone(r.stars)),
        "GitHub stars",
        "Thank you for the support!",
      ];
    case "age":
      return [age(r.created!), "days since launch", "Created " + r.created];
    case "reach":
      return [fmt(r.dependents), "dependents", "Public repositories"];
    case "license":
      return [r.license!, "project license", r.languages[0]?.name ?? ""];
    case "release":
    case "version":
      return [r.releases![0].name, "latest release", r.releases![0].date];
    default: {
      const growth = deltas(r.history),
        peak = Math.max(...growth);
      return [
        "+" + fmt(peak),
        "stars in a week",
        "Week of " + r.history[growth.indexOf(peak)].date,
      ];
    }
  }
}

export function comparisonData(r: Source, slug: string) {
  let rows: [string, number | undefined][];
  let suffix = "";
  if (isAccount(r)) {
    const p = r.projects,
      days = r.contributions ?? [],
      stats = activityStats(days);
    switch (slug) {
      case "user-languages":
        rows = p!.languages.slice(0, 5).map((l) => [l.name, l.count]);
        suffix = " repos";
        break;
      case "user-projects":
      case "user-podium":
        rows = p!.top
          .slice(0, slug === "user-podium" ? 3 : 5)
          .map((t) => [t.name, t.stars]);
        suffix = " stars";
        break;
      case "user-stats":
        rows = [
          ["Original repos", p!.originals],
          ["Stars earned", p!.stars],
          ["Forks", p!.forks],
        ];
        break;
      case "user-library":
        rows = [
          ["Originals", p!.originals],
          ["Forks", Math.max(0, r.repos - p!.originals)],
        ];
        break;
      case "user-recap":
        rows = [
          ["Contributions", stats.total],
          ["Active days", stats.active],
          ["Best day", Math.max(...days.map((d) => d.count))],
          ["Best streak", stats.best],
        ];
        break;
      case "user-streak":
        rows = [
          ["Current streak", stats.current],
          ["Best streak", stats.best],
          ["Active days", stats.active],
        ];
        break;
      default:
        rows = [
          ["Weekdays", sum(stats.weekdays.slice(1, 6))],
          ["Weekends", stats.weekdays[0] + stats.weekdays[6]],
        ];
    }
  } else {
    switch (slug) {
      case "stats":
        rows = [
          ["Stars", r.stars],
          ["Forks", r.forks],
          ["Watching", r.watchers],
          ["Commits", r.commits],
          ["Issues", r.issues],
          ["Open PRs", r.pulls],
        ];
        break;
      case "languages":
      case "spectrum":
      case "stack": {
        const langs = r.languages.filter((l) => l.percentage > 0);
        rows = langs.slice(0, 5).map((l) => [l.name, l.percentage]);
        if (langs.length > 5)
          rows.push(["Other", sum(langs.slice(5).map((l) => l.percentage))]);
        suffix = "%";
        break;
      }
      case "momentum": {
        const gains = deltas(r.history);
        rows = [4, 13, 52].map((n) => [
          "Last " + Math.min(n, gains.length) + " weeks",
          sum(gains.slice(-n)),
        ]);
        suffix = " stars";
        break;
      }
      case "pulls":
        rows = [
          ["Issues", r.issues],
          ["Pull requests", r.pulls],
        ];
        break;
      case "branch":
        rows = [
          ["Branches", r.branches],
          ["Tags", r.tags],
        ];
        break;
      case "community":
        rows = [
          ["Contributors", r.contributorCount],
          ["Forks", r.forks],
          ["Watchers", r.watchers],
        ];
        break;
      case "recap":
        rows = [
          ["Commits", sum(r.activity.flat())],
          ["Active days", r.activity.flat().filter(Boolean).length],
          ["Best week", Math.max(...r.activity.map(sum))],
        ];
        break;
      default:
        rows = [
          ["Lines added", sum(r.changes!.map((d) => d[1]))],
          ["Lines removed", -sum(r.changes!.map((d) => d[2]))],
        ];
    }
  }
  return rows.map(([name, n]) => ({
    name,
    value: n ?? 0,
    display:
      (suffix === "%" && n && n < 0.1 ? "<0.1" : fmt(n)) +
      (n === 1 ? suffix.replace(/s$/, "") : suffix),
  }));
}
