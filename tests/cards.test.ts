import assert from "node:assert/strict";
import { test } from "node:test";
import {
  parseContributions,
  publicProjects,
  sourceProjects,
} from "../src/lib/account";
import { draw, milestone } from "../src/lib/draw";
import example from "../src/lib/example.json";
import { starHistory, starSeries } from "../src/lib/history";
import { layoutsFor } from "../src/lib/layouts";
import {
  type Account,
  available,
  badge,
  cards,
  defaults,
  fromQuery,
  imagePath,
  isAccount,
  mix,
  parseRepo,
  parseUser,
  type Size,
  sizes,
  slugs,
  themes,
  userCard,
} from "../src/lib/model";
import { parseDraft } from "../src/lib/readme";
import { fitLines, textWidth } from "../src/lib/typography";
import { activityStats } from "../src/lib/user-art";

const account: Account = {
  kind: "user",
  name: "example",
  displayName: "Example Author",
  bio: "Build & share",
  repos: 1,
  followers: 125,
  following: 32,
  gists: 2,
  joined: "2020-05-02",
  updated: "2026-12-17",
  contributions: Array.from({ length: 368 }, (_, i) => ({
    date: new Date(Date.UTC(2025, 11, 14 + i)).toISOString().slice(0, 10),
    count: i % 5,
  })),
  projects: {
    stars: 15,
    forks: 3,
    originals: 1,
    languages: [{ name: "TypeScript", count: 1 }],
    top: [{ name: "demo", stars: 15 }],
    recent: [{ name: "demo", pushed: "2026-12-17" }],
  },
};

test("public repo input accepts GitHub links and rejects invalid paths", () => {
  for (const input of [
    "shadcn-ui/ui",
    "https://github.com/shadcn-ui/ui/",
    " github.com/shadcn-ui/ui.git ",
  ])
    assert.equal(parseRepo(input), "shadcn-ui/ui");
  for (const input of [
    "foo",
    "gitlab.com/user/repo",
    "org/repo/extra",
    "org/..",
    "org/x?abc=1",
    "https://other.com/foo/bar",
    "org/%2e%2e",
    "a/b#id",
  ])
    assert.equal(parseRepo(input), null);
});
test("GitHub star history is ordered, deduplicated and summed without scaling", async () => {
  const weeks = Array.from({ length: 31 }, (_, i) => ({
    week: 1766275200 - i * 604800,
    total: i === 0 ? 4 : 1,
  }));
  const results = await starHistory(async (page) =>
    weeks.slice((page - 1) * 30, page * 30),
  );
  assert.equal(results.length, 31);
  assert.equal(results[0].value, 1);
  assert.equal(results.at(-1)!.value, 34);
  assert.deepEqual(starSeries([weeks, [weeks[0]]]), results);
  assert.throws(() => starSeries([[weeks[0], weeks[3]]]));
  await assert.rejects(() =>
    starHistory(async (page) => {
      if (page === 2) throw Error("Rate limit");
      return weeks.slice(0, 30);
    }),
  );
});
test("milestones never announce a target that has not been reached", () => {
  assert.deepEqual(
    [0, 1, 4, 10, 99, 525, 130822].map(milestone),
    [0, 1, 2, 10, 50, 500, 100000],
  );
});
test("all card styles and sizes serialize to a matching live embed", () => {
  for (const i of cards.keys()) {
    const source = userCard(i) ? account : example;
    assert.equal(available(source, i), true, slugs[i]);
    assert.equal(
      available(isAccount(source) ? example : account, i),
      false,
      slugs[i],
    );
    assert.ok(!imagePath(source.name, i, defaults(mix[i])).includes("?"));
    for (const theme of themes.keys())
      for (const size of Object.keys(sizes) as Size[]) {
        const opts = {
          theme,
          size,
          accent: "#aade13",
          title: "Hello & world )",
          subtitle: "npm",
          labels: false,
        };
        const url = new URL(
          imagePath(source.name, i, opts),
          "https://example.org",
        );
        assert.equal(
          url.pathname,
          isAccount(source)
            ? "/user/example/" + slugs[i].slice(5) + ".svg"
            : "/image/" + source.name + "/" + slugs[i] + ".svg",
        );
        assert.deepEqual(fromQuery(url.searchParams, i), opts);
        const svg = draw(source, i, opts);
        assert.ok(
          svg.includes('height="' + (badge(i) ? 28 : sizes[size].height) + '"'),
        );
        assert.doesNotMatch(svg, /NaN|undefined|Infinity|<script/);
        assert.equal(svg, draw(source, i, fromQuery(url.searchParams, i)));
      }
  }
});
test("custom text cannot introduce SVG elements", () => {
  const opts = fromQuery(
    new URLSearchParams({
      title: "</text><script>Bad&",
      accent: '" onload="bad',
      theme: "missing",
    }),
    5,
  );
  const svg = draw(example, 5, opts);
  assert.match(svg, /&lt;script&gt;/);
  assert.doesNotMatch(svg, /onload|<script>/);
});
test("missing data does not produce invented graphs", () => {
  const r = { ...example, activity: [], history: [], languages: [] };
  assert.match(draw(r, 0, defaults(0)), /No historical data/);
  assert.match(draw(r, 2, defaults(2)), /activity unavailable/);
  assert.match(draw(r, 4, defaults(5)), /No language data/);
});
test("all weeks are in bounds in the square and two-column calendars", () => {
  for (const size of ["square", "pair"] as const) {
    const svg = draw(example, cards.indexOf("Commit calendar"), {
      ...defaults(1),
      size,
    });
    const days = [
      ...svg.matchAll(
        /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="3.5"/g,
      ),
    ];
    assert.equal(days.length, 364);
    for (const [, x, y, w, h] of days) {
      assert.ok(Number(x) + Number(w) <= 600);
      assert.ok(Number(y) + Number(h) <= sizes[size].height / 2);
    }
  }
});
test("public avatars appear in exports and empty star charts stay factual", () => {
  const svg = draw({ ...example, stars: 0, history: [] }, 0, defaults(3));
  assert.match(svg, /href="data:image\/png;base64,/);
  assert.doesNotMatch(svg, /Waiting for|estimated history/);
  assert.match(svg, />0<\/text>/);
});
test("star history uses equal outer insets for small and large axis values", () => {
  for (const size of Object.keys(sizes) as Size[]) {
    for (const stars of [9, 130822]) {
      const r = {
        ...example,
        stars,
        history: [
          { date: "2026-10-01", value: 1 },
          { date: "2026-10-08", value: stars },
        ],
      };
      const svg = draw(r, 0, { ...defaults(0), size });
      const plot = svg.match(
        /<g transform="translate\((\d+) \d+\)">\s*<defs><linearGradient id="fade"/,
      );
      const end = svg.match(/<circle cx="(\d+)" cy="0" r="5.5"/);
      assert.ok(plot && end);
      const left = Number(plot[1]);
      const labelWidth = Math.ceil((stars === 9 ? 1 : 6) * 14 * 0.61);
      assert.equal(left - 10 - labelWidth, 600 - left - Number(end[1]));
    }
  }
});

test("square repository card uses the full description and groups the link below it", () => {
  const r = {
    ...example,
    name: "serve-bd/serve",
    description:
      "Your own cloud for apps, databases and services. Self-hosted and open source.",
    website: "https://serve.bd",
    stars: 9,
    forks: 1,
  };
  const svg = draw(r, cards.indexOf("Repository card"), {
    ...defaults(1),
    size: "square",
  });
  const labels = Array.from(
    svg.matchAll(/<text [^>]*y="([\d.]+)" [^>]*>([^<]+)<\/text>/g),
    (m) => ({ y: Number(m[1]), text: m[2] }),
  );
  const link = labels.findIndex((l) => l.text === r.website);
  assert.equal(
    labels
      .slice(1, link)
      .map((l) => l.text)
      .join(" "),
    r.description,
  );
  assert.ok(
    labels[link].y - labels[link - 1].y < labels[link + 1].y - labels[link].y,
  );
  assert.deepEqual(
    labels.slice(link + 1).map((l) => l.text),
    ["9 stars", "1 fork", "TypeScript"],
  );
});

test("skyline bars meet the bottom edge and clear the heading at every ratio", () => {
  for (const size of Object.keys(sizes) as Size[]) {
    const svg = draw(example, cards.indexOf("Commit skyline"), {
      ...defaults(1),
      size,
    });
    const h = Number(svg.match(/viewBox="0 0 \d+ (\d+)"/)![1]);
    const heading = Number(
      svg.match(/<text [^>]*y="(\d+)" [^>]*>Commit skyline<\/text>/)![1],
    );
    const bars = [
      ...svg.matchAll(
        /<rect x="[^"]+" y="([\d.-]+)" width="[^"]+" height="([\d.]+)" rx="0" [^>]*opacity="0.96"/g,
      ),
    ];
    assert.equal(bars.length, example.activity.length);
    for (const [, top, height] of bars) {
      assert.ok(Number(top) > heading + 10, size);
      assert.ok(Math.abs(Number(top) + Number(height) - h) < 0.001, size);
    }
  }
});

test("long versions fit without horizontally distorting text at any size", () => {
  const version = "@company-ui/library@2.3.1-beta.22";
  for (const size of Object.keys(sizes) as Size[]) {
    const svg = draw(
      { ...example, releases: [{ ...example.releases[0], name: version }] },
      cards.indexOf("Latest version"),
      { ...defaults(0), size },
    );
    assert.ok(svg.includes(">" + version + "</text>"));
    assert.doesNotMatch(svg, /lengthAdjust|textLength/);
  }
});

test("empty contribution cards leave a full line between heading and message", () => {
  for (const size of Object.keys(sizes) as Size[]) {
    const svg = draw(
      { ...example, activity: [] },
      cards.indexOf("Contributions"),
      { ...defaults(2), size },
    );
    const heading = Number(
      svg.match(/<text [^>]*y="(\d+)" [^>]*>Contributions<\/text>/)![1],
    );
    const message = Number(
      svg.match(
        /<text [^>]*y="(\d+)" [^>]*>Commit activity unavailable<\/text>/,
      )![1],
    );
    assert.ok(message - heading >= 46, size);
  }
});

test("list rows reserve the measured right column and use extra width or height", () => {
  const index = slugs.indexOf("history");
  const render = (size: Size) => draw(example, index, { ...defaults(0), size });
  const first = (size: Size) => render(size).match(/>(chore[^<]*)<\/text>/)![1];
  assert.match(first("landscape"), /6\.3\.1 to 6\.3\.2/);
  assert.ok(first("wide").length > first("landscape").length);
  for (const size of ["pair", "square"] as const) {
    const svg = render(size);
    const words = Array.from(
      svg.matchAll(/<text [^>]*>([^<]+)<\/text>/g),
      (m) => m[1],
    ).join(" ");
    for (const commit of example.recent.slice(0, 4))
      assert.ok(words.includes(commit.message + " " + commit.hash));
  }
  const narrow = fitLines("i".repeat(100), 300, 19)[0],
    wide = fitLines("W".repeat(100), 300, 19)[0];
  assert.ok(
    narrow.length > wide.length &&
      textWidth(narrow, 19) <= 300 &&
      textWidth(wide, 19) <= 300,
  );
});

test("username inputs do not require an owner/repo pair", () => {
  for (const input of ["example", "@example", "https://github.com/example/"])
    assert.equal(parseUser(input), "example");
  for (const input of [
    "example/name",
    "foo?bar",
    "@",
    "https://other.test/user",
    "../../etc",
  ])
    assert.equal(parseUser(input), null);
  const limited = { ...account, projects: undefined, contributions: undefined };
  assert.ok(available(limited, slugs.indexOf("user-profile")));
  assert.ok(!available(limited, slugs.indexOf("user-calendar")));
  assert.ok(!available(limited, slugs.indexOf("user-stats")));
});

test("profile contributions use actual tooltip counts, sorted by day", () => {
  const day = (date: string, value: string) =>
    `<td id="${date}" data-date="${date}" data-level="3"></td><tool-tip for="${date}">${value} on Monday</tool-tip>`;
  const html =
    day("2026-12-16", "1,210 contributions") +
    day("2026-12-15", "No contributions") +
    day("2026-12-17", "1 contribution");
  const result = parseContributions(html)!;
  assert.deepEqual(
    result.map((d) => d.count),
    [0, 1210, 1],
  );
  assert.equal(activityStats(result).current, 2);
  assert.equal(activityStats(result).total, 1211);
  assert.equal(
    parseContributions(html + '<td id="bad" data-date="2026-12-18"></td>'),
    undefined,
  );
});
test("account project totals exclude forks and reject partial or private results", async () => {
  const project = {
    name: "demo",
    id: 1,
    owner: { login: "example" },
    language: "Ruby",
    private: false,
    fork: false,
    stargazers_count: 21,
    forks_count: 2,
    pushed_at: "2026-12-15T00:00:00Z",
  };
  const stats = await publicProjects("example", 2, async () => [
    project,
    { ...project, id: 2, fork: true },
  ]);
  assert.equal(stats?.stars, 21);
  assert.deepEqual(stats?.languages, [{ name: "Ruby", count: 1 }]);
  assert.equal(
    await publicProjects("example", 1, async () => [
      { ...project, private: true },
    ]),
    undefined,
  );
  assert.equal(
    await publicProjects("example", 2, async () => [project]),
    undefined,
  );
});

test("Stars earned requires complete public source pages and matches the badge", async () => {
  const page = (
    name: string,
    count: string,
    next = false,
  ) => `<div class="user-repo-search-results-summary"><strong>2</strong> results for <strong>source</strong></div>
    <li class="public source" itemprop="owns"><a href="/example/${name}" itemprop="name codeRepository"></a>
    <svg aria-label="star"></svg> ${count} </li>${next ? '<a rel="next"></a>' : ""}`;
  const a = page("project-one", "1,234", true),
    b = page("project-two", "5");
  const projects = await sourceProjects("example", async (n) =>
    n === 1 ? a : b,
  );
  assert.equal(projects?.stars, 1239);
  assert.equal(await sourceProjects("example", async () => b), undefined);
  assert.equal(await sourceProjects("example", async () => a), undefined);
  assert.equal(await sourceProjects("unrelated", async () => b), undefined);
  for (const slug of ["user-stars", "user-stars-badge"] as const) {
    const idx = slugs.indexOf(slug);
    assert.equal(available({ ...account, projects: undefined }, idx), false);
    assert.match(
      draw({ ...account, projects }, idx, defaults(8)),
      />1,239<\/text>/,
    );
    assert.match(
      draw(
        { ...account, projects: { ...account.projects!, stars: 0 } },
        idx,
        defaults(8),
      ),
      />0<\/text>/,
    );
  }
});

test("project stars follow each count with consistent spacing at every ratio", () => {
  const idx = slugs.indexOf("user-projects");
  for (const size of Object.keys(sizes) as Size[]) {
    for (const largest of [62, 134567]) {
      const top = [
        { name: "first", stars: largest },
        { name: "second", stars: 9 },
      ];
      const svg = draw(
        { ...account, projects: { ...account.projects!, top } },
        idx,
        { ...defaults(5), size },
      );
      const icons = [
        ...svg.matchAll(
          /<path d="m12 2 [^"]+" transform="translate\(([\d.]+) [\d.]+\) scale\(([\d.]+)\)"/g,
        ),
      ];
      assert.equal(icons.length, 2);
      assert.equal(icons[0][1], icons[1][1]);
      for (const [i, entry] of top.entries()) {
        const count = svg.match(
          new RegExp(
            '<text x="([0-9]+)"[^>]*>' +
              entry.stars.toLocaleString("en-US") +
              "</text>",
          ),
        )!;
        assert.equal(Number(icons[i][1]) - Number(count[1]), 6);
      }
    }
  }
});

test("every image clips its full canvas and keeps the selected radius in the URL", () => {
  for (const i of cards.keys()) {
    const source = userCard(i) ? account : example;
    const max = badge(i) ? 14 : 48;
    const base = defaults(mix[i]);
    for (const value of [undefined, 0, 9, max]) {
      const opts = value === undefined ? base : { ...base, radius: value };
      const expected = value ?? (badge(i) ? 5 : 18);
      const url = new URL(
        imagePath(source.name, i, opts),
        "https://example.org",
      );
      assert.deepEqual(fromQuery(url.searchParams, i), opts);
      assert.match(
        draw(source, i, opts),
        new RegExp(
          '<clipPath id="(?:badge|card-corners)"><rect [^>]*rx="' +
            expected +
            '"/>',
        ),
        slugs[i],
      );
    }
    assert.equal(fromQuery(new URLSearchParams("radius=999"), i).radius, max);
    assert.equal(
      fromQuery(new URLSearchParams("radius=2%22%20onload"), i).radius,
      undefined,
    );
  }
});
test("rounded corners are transparent in raster exports for every aspect ratio and badges", async () => {
  const sharp = (await import("sharp")).default;
  for (const size of Object.keys(sizes) as Size[]) {
    for (const i of [
      0,
      slugs.indexOf("user-banner"),
      slugs.indexOf("stars-badge"),
    ]) {
      const source = userCard(i) ? account : example;
      for (const radius of [0, undefined]) {
        const svg = draw(source, i, { ...defaults(3), size, radius });
        const { data, info } = await sharp(Buffer.from(svg))
          .ensureAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });
        const alpha = (x: number, y: number) =>
          data[(y * info.width + x) * 4 + 3];
        for (const x of [0, info.width - 1])
          for (const y of [0, info.height - 1])
            assert.equal(
              alpha(x, y),
              radius === 0 ? 255 : 0,
              slugs[i] + " " + size,
            );
        assert.equal(
          alpha(Math.floor(info.width / 2), Math.floor(info.height / 2)),
          255,
        );
      }
    }
  }
});

test("profile charts use measured windows and hide when the history is too short", async () => {
  const { strongestWeek } = await import("../src/lib/profile-cards");
  assert.deepEqual(strongestWeek([0, 4, 1, 1, 1, 1, 1, 4, 0]), {
    start: 1,
    best: 13,
  });
  assert.deepEqual(strongestWeek(Array(14).fill(0)), { start: 0, best: 0 });
  for (const [slug, length] of [
    ["user-30days", 30],
    ["user-pace", 112],
    ["user-best-week", 7],
    ["user-month-grid", 28],
  ] as const) {
    const i = slugs.indexOf(slug);
    assert.ok(
      available(
        { ...account, contributions: account.contributions!.slice(0, length) },
        i,
      ),
    );
    assert.ok(
      !available(
        {
          ...account,
          contributions: account.contributions!.slice(0, length - 1),
        },
        i,
      ),
    );
  }
  for (const slug of [
    "user-spotlight",
    "user-forks",
    "user-impact",
    "user-podium",
    "user-library",
  ] as const) {
    assert.ok(
      !available({ ...account, projects: undefined }, slugs.indexOf(slug)),
    );
  }
});

test("every layout survives a live embed and a README draft in all supported ratios", () => {
  for (const [i, slug] of slugs.entries()) {
    const source = userCard(i) ? { ...account, avatar: "YQ==" } : example;
    const layouts = layoutsFor(slug);
    assert.ok(layouts.length >= 3, slug);
    const outputs = new Set<string>();
    for (const layout of layouts) {
      const opts = {
        ...defaults(mix[i]),
        ...(layout === "classic" ? {} : { layout }),
      };
      outputs.add(draw(source, i, opts));
      for (const size of (badge(i)
        ? ["landscape"]
        : Object.keys(sizes)) as Size[]) {
        const options = {
          ...opts,
          size,
          ...(badge(i) ? {} : { hideHeader: true }),
        };
        const path = imagePath(source.name, i, options);
        const live = fromQuery(
          new URL(path, "https://example.org").searchParams,
          i,
        );
        assert.deepEqual(live, options, path);
        const draft = [
          { id: "one", kind: "cards", items: [{ slug, options }] },
        ];
        assert.deepEqual(parseDraft(JSON.stringify(draft)), draft);
        const svg = draw(source, i, live);
        assert.ok(
          !/NaN|undefined|Infinity|<script|id="owner"|(?:width|height|rx|r)="-/.test(
            svg,
          ),
          path,
        );
        assert.equal(
          svg.split("<g ").length - 1,
          svg.split("</g>").length - 1,
          path,
        );
      }
    }
    assert.equal(outputs.size, layouts.length, slug);
  }
});

test("unknown or incompatible layouts fall back to Classic and invalid drafts are rejected", () => {
  for (const layout of [
    "<svg>",
    "constructor",
    "ticket",
    "editorial",
    "toString",
  ]) {
    assert.deepEqual(
      fromQuery(new URLSearchParams({ layout }), 0),
      defaults(mix[0]),
    );
    assert.throws(() =>
      parseDraft(
        JSON.stringify([
          {
            kind: "cards",
            id: "one",
            items: [{ slug: "stars", options: { ...defaults(0), layout } }],
          },
        ]),
      ),
    );
  }
  assert.throws(() =>
    parseDraft(
      JSON.stringify([
        {
          kind: "cards",
          id: "one",
          items: [
            { slug: "stars", options: { ...defaults(0), hideHeader: "true" } },
          ],
        },
      ]),
    ),
  );
});

test("star chart layouts keep actual totals and handle missing history", () => {
  for (const layout of layoutsFor("stars")) {
    const options = { ...defaults(2), layout, hideHeader: true };
    const svg = draw({ ...example, stars: 1234 }, 0, options);
    assert.ok(svg.includes("1,234"), layout);
    assert.ok(!svg.includes('id="owner"'), layout);
    const missing = draw({ ...example, history: [], stars: 1 }, 0, options);
    assert.ok(missing.includes("No historical data available"), layout);
    const zero = draw({ ...example, history: [], stars: 0 }, 0, options);
    assert.ok(!/NaN|Infinity|undefined/.test(zero), layout);
  }
});

test("Editorial uses GitHub data, falls back to star history or facts and keeps the owner's header optional", () => {
  const opts = fromQuery(new URLSearchParams("layout=editorial"), 1);
  assert.equal(themes[opts.theme], "Espresso");
  assert.equal(
    imagePath("me/example", 1, opts),
    "/image/me/example/repository.svg?layout=editorial",
  );
  const repo = {
    ...example,
    name: "me/example",
    activity: [[9, 3, 0, 0, 0, 0, 0]],
    releases: [{ name: "v1.2.3", date: "2026-12-15" }],
  };
  const svg = draw(repo, 1, opts);
  for (const t of [
    "12 commits",
    "v1.2.3",
    "Dec 15, 2026",
    "Fraunces",
    "@me",
    "example",
  ])
    assert.ok(svg.includes(t), t);
  assert.ok(!/button|<a |<script|<foreignObject/.test(svg));
  const hidden = draw({ ...repo, activity: [] }, 1, {
    ...opts,
    hideHeader: true,
  });
  assert.ok(hidden.includes("Star history"));
  assert.ok(!hidden.includes("@me") && !hidden.includes('id="owner"'));
  const empty = draw(
    { ...repo, activity: [], history: [], releases: [], languages: [] },
    1,
    opts,
  );
  assert.ok(empty.includes("Project details"));
  assert.ok(!/NaN|undefined|Infinity/.test(empty));
});
