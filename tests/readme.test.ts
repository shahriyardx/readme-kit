import assert from "node:assert/strict";
import { test } from "node:test";
import { needsStar } from "../src/lib/access";
import example from "../src/lib/example.json";
import {
  type Account,
  defaults,
  imagePath,
  type Options,
  type Source,
  slugs,
  themes,
} from "../src/lib/model";
import {
  availableCards,
  graphic,
  importReadme,
  parseDraft,
  renderReadme,
  type Section,
  starter,
  templates,
} from "../src/lib/readme";

const host = "https://images.example.org";
const profile: Account = {
  kind: "user",
  name: "dev",
  displayName: "Ada *Lee*",
  bio: "Code & [design]",
  followers: 5,
  following: 2,
  repos: 1,
  updated: "2026-12-10",
  contributions: [{ date: "2026-12-10", count: 2 }],
  projects: {
    stars: 3,
    forks: 4,
    originals: 1,
    languages: [{ name: "TypeScript", count: 1 }],
    top: [{ name: "demo", stars: 3 }],
    recent: [],
  },
};
function output(source: Source, blocks: Section[]) {
  return renderReadme(source, blocks, host, (i, o) =>
    needsStar(i) ? "" : imagePath(source.name, i, o),
  );
}
test("each starter creates a free README for the selected source and survives a draft round trip", () => {
  for (const source of [example, profile]) {
    for (const [n, template] of templates(source).entries()) {
      const blocks = starter(source, n);
      const draft = parseDraft(JSON.stringify(blocks));
      assert.deepEqual(draft, blocks);
      const { markdown, missing } = output(source, draft);
      assert.deepEqual(missing, []);
      if (template.name === "Blank") {
        assert.equal(markdown, "");
        continue;
      }
      assert.ok(
        markdown.includes(
          host +
            (source === profile ? "/user/" : "/image/") +
            source.name +
            "/",
        ),
        template.name,
      );
      assert.ok(markdown.includes("https://github.com/" + source.name));
      assert.ok(!markdown.includes("<svg"));
      if (template.name === "Compact") {
        assert.match(markdown, /-badge\.svg/);
        assert.doesNotMatch(markdown, /width=/);
      }
      if (template.name === "Portfolio")
        assert.match(markdown, /https:\/\/github.com\/dev\/demo/);
      if (template.name === "Quickstart")
        assert.ok(
          markdown.includes(
            "git clone https://github.com/" + source.name + ".git",
          ),
        );
    }
  }
});
test("profile headings escape Markdown and omit cards with missing data", () => {
  const sparse = { ...profile, projects: undefined, contributions: undefined };
  const { markdown, missing } = output(sparse, starter(sparse, 0));
  assert.deepEqual(missing, []);
  assert.ok(markdown.startsWith("# Ada \\*Lee\\*\n\nCode & \\[design\\]"));
  assert.match(markdown, /profile\.svg/);
  assert.doesNotMatch(markdown, /calendar\.svg|languages\.svg/);
  const unavailable = output(sparse, starter(profile, 0));
  assert.equal(unavailable.markdown, "");
  assert.ok(unavailable.missing.includes("Top languages"));
});
test("preserve user Markdown, image options and pair order, with HTML escaping", () => {
  const first = graphic(0, { ...defaults(3), size: "square", labels: false });
  const second = graphic(1);
  const blocks: Section[] = [
    { id: "intro", kind: "text", text: "    indented code" },
    { id: "next", kind: "divider" },
    { id: "pair", kind: "cards", items: [first, second] },
  ];
  const { markdown } = output(example, blocks);
  assert.ok(
    markdown.startsWith('    indented code\n\n---\n\n<img width="49%"'),
  );
  assert.equal(markdown.match(/width="49%"/g)?.length, 2);
  assert.match(
    markdown,
    /stars.svg\?theme=sunset&amp;size=pair&amp;labels=off.*repository.svg\?size=pair/,
  );
  assert.equal(first.options.size, "square");
});
test("signed card URLs come from current access and a locked card blocks the whole export", () => {
  const i = slugs.indexOf("milestone");
  const blocks: Section[] = [
    { id: "intro", kind: "text", text: "My project" },
    { id: "star", kind: "cards", items: [graphic(i)] },
  ];
  assert.deepEqual(output(example, blocks), {
    markdown: "",
    missing: ["Star milestone"],
  });
  const signed = renderReadme(
    example,
    blocks,
    host,
    (i, o) => imagePath(example.name, i, o) + "?sig=signed",
  );
  assert.match(signed.markdown, /milestone\.svg\?sig=signed\)/);
  assert.doesNotMatch(JSON.stringify(blocks), /sig=/);
});
test("reject duplicate IDs, malformed cards, missing slugs and invalid style options", () => {
  const block = { id: "a", kind: "divider" };
  for (const input of [
    [block, block],
    [{ id: "b", kind: "text" }],
    ...[
      [],
      [{}],
      [{ ...graphic(0), slug: "missing" }],
      [graphic(0, defaults(500))],
    ].map((items) => [{ ...block, kind: "cards", items }]),
  ]) {
    assert.throws(() => parseDraft(JSON.stringify(input)));
  }
});

test("profile templates include all structured sections and work with sparse public data", () => {
  assert.equal(templates(profile).length, 15);
  assert.equal(templates(example).length, 9);
  const portfolio = starter(
    profile,
    templates(profile).findIndex((t) => t.name === "Portfolio"),
  );
  assert.deepEqual(
    portfolio.flatMap((b) => (b.kind === "profile" ? [b.type] : [])),
    ["about", "stack", "featured", "social"],
  );
  const sparse = {
    ...profile,
    bio: "",
    projects: undefined,
    contributions: undefined,
  };
  for (const [n, t] of templates(sparse).entries()) {
    const blocks = starter(sparse, n);
    assert.deepEqual(parseDraft(JSON.stringify(blocks)), blocks);
    const { markdown, missing } = output(sparse, blocks);
    assert.deepEqual(missing, []);
    if (t.name !== "Blank") assert.match(markdown, /\/user\/dev\//);
    assert.doesNotMatch(
      markdown,
      /undefined|null|## Featured Projects|## Tech Stack|## About Me/,
    );
  }
});
test("structured fields export safe links, code labels and a project table in order", () => {
  const blocks: Section[] = [
    {
      kind: "profile",
      id: "stack",
      type: "stack",
      heading: "Skills",
      style: "text",
      body: "Go, React, C++\nGo",
    },
    {
      kind: "profile",
      id: "bio",
      type: "about",
      heading: "About Me",
      body: "I write **code**.",
    },
    {
      kind: "profile",
      id: "social",
      type: "social",
      heading: "Social Links",
      style: "text",
      layout: "inline",
      links: [
        { name: "My [site]", url: "https://example.org/(me)", description: "" },
      ],
    },
    {
      kind: "profile",
      id: "projects",
      type: "featured",
      heading: "Featured",
      layout: "table",
      links: [
        {
          name: "Demo",
          url: "https://github.com/dev/demo",
          description: "First | second",
        },
      ],
    },
  ];
  assert.deepEqual(parseDraft(JSON.stringify(blocks)), blocks);
  const md = output(profile, blocks).markdown;
  assert.ok(
    md.startsWith(
      "## Skills\n\n`Go` `React` `C++`\n\n## About Me\n\nI write **code**.",
    ),
  );
  assert.ok(md.includes("[My \\[site\\]](https://example.org/%28me%29)"));
  assert.ok(
    md.includes("| [Demo](https://github.com/dev/demo) | First \\| second |"),
  );
  assert.throws(() =>
    parseDraft(
      JSON.stringify(blocks).replace("https://example.org/", "javascript:"),
    ),
  );
});
test("existing drafts inherit default corners, while zero and custom radii survive paired embeds", () => {
  const blocks: Section[] = [
    {
      id: "cards",
      kind: "cards",
      items: [
        graphic(0, { ...defaults(0), radius: 0 }),
        graphic(1, { ...defaults(1), radius: 21 }),
      ],
    },
  ];
  const md = output(example, parseDraft(JSON.stringify(blocks))).markdown;
  assert.match(md, /size=pair&amp;radius=0.*size=pair&amp;radius=21/);
  assert.throws(() =>
    parseDraft(JSON.stringify(blocks).replace('"radius":21', '"radius":-1')),
  );
  assert.doesNotMatch(output(example, starter(example, 0)).markdown, /radius=/);
});

test("the README card library respects source, access, search, and pair eligibility", () => {
  const names = (source: Source, query: string, pairing = false) =>
    availableCards(source, needsStar, query, pairing).map((i) => slugs[i]);
  assert.deepEqual(names(profile, "   STACK    tech  "), ["user-tools"]);
  assert.ok(names(profile, "badge").includes("user-followers-badge"));
  assert.deepEqual(names(profile, "badge", true), []);
  assert.deepEqual(names(example, "Tech stack"), []);
  assert.ok(names(profile, "terminal").includes("user-terminal"));
  assert.ok(
    availableCards(profile, () => false, "terminal").includes(
      slugs.indexOf("user-terminal"),
    ),
  );
  assert.deepEqual(
    availableCards(
      { ...profile, contributions: undefined },
      () => false,
      "contribution calendar",
    ),
    [],
  );
  const every = availableCards(example, () => false, "");
  const sorted = availableCards(example, needsStar, "");
  assert.deepEqual(sorted, [
    ...every.filter((i) => !needsStar(i)),
    ...every.filter(needsStar),
  ]);
  assert.deepEqual(
    availableCards(example, () => true, ""),
    every,
  );
});
test("dark mode swaps light card styles for dark readers and leaves dark styles alone", () => {
  const free = slugs.findIndex((_, i) => !needsStar(i) && i > 0);
  const paper = { ...defaults(themes.indexOf("Paper")), accent: "#123456" };
  const signal = defaults(themes.indexOf("Signal"));
  const blocks: Section[] = [
    { id: "light", kind: "cards", items: [graphic(free, paper)] },
    { id: "dark", kind: "cards", items: [graphic(free, signal)] },
    {
      id: "pair",
      kind: "cards",
      items: [graphic(0, paper), graphic(free, paper)],
    },
  ];
  const embed = (i: number, o: Options) => imagePath(example.name, i, o);
  const plain = renderReadme(example, blocks, host, embed).markdown;
  assert.doesNotMatch(plain, /<picture>/);

  const [light, dark, pair] = renderReadme(
    example,
    blocks,
    host,
    embed,
    true,
  ).markdown.split("\n\n");
  assert.match(
    light,
    /^<picture><source media="\(prefers-color-scheme: dark\)" srcset="[^"]*theme=espresso[^"]*" \/><img alt="[^"]+" src="[^"]*theme=paper[^"]*accent=123456[^"]*" \/><\/picture>$/,
  );
  // The dark version drops the custom accent picked for a light background.
  assert.doesNotMatch(light.split("<img")[0], /accent=/);
  assert.match(dark, /^!\[/);
  assert.equal(pair.match(/<picture>/g)?.length, 2);
  assert.equal(pair.match(/width="49%"/g)?.length, 2);
});
test("imported README Markdown renders back to the same Markdown", () => {
  const embed = (i: number, o: Options) => imagePath(example.name, i, o);
  for (const source of [example, profile]) {
    for (const n of templates(source).keys()) {
      for (const dark of [false, true]) {
        const { markdown } = renderReadme(
          source,
          starter(source, n),
          host,
          embed,
          dark,
        );
        const back = importReadme(markdown);
        assert.deepEqual(parseDraft(JSON.stringify(back)), back);
        assert.equal(
          renderReadme(source, back, host, embed, dark).markdown,
          markdown,
        );
      }
    }
  }
  const own = "Hi\n\n```\n---\n![x](https://a.org/user/dev/stars.svg)\n```";
  assert.deepEqual(
    importReadme(own).map((b) => b.kind),
    ["text"],
  );
  assert.deepEqual(
    importReadme(
      "Intro\n\n---\n\n![Stars](https://x.dev/user/dev/stars.svg?theme=signal) ![Pic](https://x.dev/me.png)",
    ).map((b) => b.kind),
    ["text", "divider", "text"],
  );
});
