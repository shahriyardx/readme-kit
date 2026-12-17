import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { GET } from "../src/app/icons/[file]/route";
import { draw } from "../src/lib/draw";
import {
  type Account,
  defaults,
  fromQuery,
  imagePath,
  type Size,
  sizes,
  slugs,
} from "../src/lib/model";
import { logoSVG, technologyMark } from "../src/lib/profile-icon-svg";
import { detectNetwork, iconPath, networkKeys } from "../src/lib/profile-icons";
import { parseDraft } from "../src/lib/readme";
import {
  type ProfileSection,
  sectionMarkdown,
  validProfileSection,
} from "../src/lib/readme-sections";

const names = [
  "JavaScript",
  "PHP",
  "TypeScript",
  "CSS",
  "Ruby",
  "CoffeeScript",
  "Shell",
];
const origin = "https://cards.example.org";
const stack = {
  id: "1",
  kind: "profile",
  type: "stack",
  body: names.join(", "),
  heading: "",
} as const;
const social = {
  id: "2",
  kind: "profile",
  type: "social",
  layout: "inline",
  links: [
    {
      name: "Find me",
      url: "https://www.linkedin.com/in/dev",
      description: "",
    },
  ],
  heading: "",
} satisfies ProfileSection;

test("README logos use the chosen host, style, platform and clickable links", () => {
  assert.equal(
    sectionMarkdown(stack, origin),
    names
      .map(
        (name) =>
          "![" + name + "](" + origin + "/icons/tech.svg?name=" + name + ")",
      )
      .join(" "),
  );
  assert.equal(
    sectionMarkdown({ ...social, style: "dark" }, origin),
    "[![Find me](https://cards.example.org/icons/linkedin.svg?name=Find+me&style=dark)](https://www.linkedin.com/in/dev)",
  );
  assert.match(
    sectionMarkdown(
      {
        ...social,
        links: [{ ...social.links[0], platform: "github" }],
        style: "icons",
      },
      origin,
    ),
    /github\.svg\?name=Find\+me&style=icons/,
  );
  assert.equal(
    sectionMarkdown({ ...social, style: "text" }, origin),
    "[Find me](https://www.linkedin.com/in/dev)",
  );
  assert.equal(detectNetwork("mailto:test@example.org", "Contact"), "email");
  assert.equal(detectNetwork("https://notgithub.com", "Personal"), "website");
  assert.equal(
    detectNetwork("https://github.com.invalid", "Personal"),
    "website",
  );
  assert.ok(validProfileSection(stack));
  assert.ok(validProfileSection(social));
  assert.throws(() =>
    parseDraft(JSON.stringify([{ ...stack, style: "constructor" }])),
  );
  assert.throws(() =>
    parseDraft(
      JSON.stringify([
        { ...social, links: [{ ...social.links[0], platform: "__proto__" }] },
      ]),
    ),
  );
});

test("real technology marks and the complete social icon set rasterize", async () => {
  for (const name of names) {
    assert.ok(technologyMark(name), name);
    const svg = logoSVG(name, "icons");
    const info = await sharp(Buffer.from(svg))
      .png()
      .toBuffer({ resolveWithObject: true });
    assert.equal(info.info.width, 44, name);
    assert.equal(info.info.height, 44, name);
  }
  for (const key of networkKeys) {
    const svg = logoSVG(key, "dark", key);
    assert.match(svg, /<path/);
    assert.doesNotMatch(svg, /undefined/);
    await sharp(Buffer.from(svg)).png().toBuffer();
  }
  const fallback = logoSVG("Unknown <script>", "icons");
  assert.match(fallback, /Unknown &lt;script&gt;<\/text>/);
  assert.doesNotMatch(fallback, /<script>/);
});

test("icon endpoint restricts paths and styles and returns standalone images", async () => {
  const request = async (path: string) =>
    GET(new Request(origin + path), {
      params: Promise.resolve({ file: path.split("?")[0].split("/").pop()! }),
    });
  const result = await request(iconPath("C++", "icons"));
  assert.equal(result.status, 200);
  assert.match(result.headers.get("content-type")!, /image\/svg/);
  assert.equal(await result.text(), logoSVG("C++", "icons"));
  assert.equal((await request("/icons/constructor.svg?name=x")).status, 404);
  assert.equal((await request("/icons/tech.svg?name=x&style=bad")).status, 400);
  assert.equal((await request("/icons/tech.svg")).status, 400);
});

test("None removes both the tile and cached white badges across all card sizes", () => {
  const i = slugs.indexOf("user-tools");
  const user: Account = {
    kind: "user",
    name: "test",
    displayName: "Test",
    bio: "",
    repos: 6,
    followers: 3,
    following: 1,
    joined: "2022-01-01",
    updated: "2026-12-17",
    projects: {
      stars: 1,
      forks: 0,
      originals: 6,
      top: [],
      recent: [],
      languages: names.slice(0, 6).map((name, j) => ({
        name,
        count: 1,
        icon: Buffer.from(
          j % 2 ? logoSVG(name, "icons") : technologyMark(name)!,
        ).toString("base64"),
      })),
    },
  };
  assert.match(draw(user, i, defaults(0)), />CoffeeScript<\/text>/);
  for (const size of Object.keys(sizes) as Size[]) {
    const o = {
      ...defaults(0),
      size,
      iconBg: "none",
      minimal: true,
      labels: false,
    };
    const src = new URL(imagePath(user.name, i, o), origin);
    assert.deepEqual(fromQuery(src.searchParams, i), o);
    const svg = draw(user, i, o);
    assert.doesNotMatch(svg, /<text|stroke-opacity="\.25"/);
    const marks = Array.from(
      svg.matchAll(/data:image\/svg\+xml;base64,([a-z0-9+/=]+)/gi),
      (m) => atob(m[1]),
    );
    assert.equal(marks.length, 6);
    for (const mark of marks)
      assert.doesNotMatch(mark, /role="img"|<rect x="\.5"/);
    assert.match(marks.at(-1)!, /fill="#f8fafc"/);
  }
  const opts = {
    ...defaults(0),
    iconBg: "ffddee",
    iconShape: "circle" as const,
  };
  assert.deepEqual(
    fromQuery(new URL(imagePath(user.name, i, opts), origin).searchParams, i),
    opts,
  );
  assert.match(draw(user, i, opts), /fill="#ffddee"/);
  assert.equal(
    fromQuery(new URLSearchParams('iconBg=red" onload="oops'), i).iconBg,
    undefined,
  );
  assert.throws(() =>
    parseDraft(
      JSON.stringify([
        {
          kind: "cards",
          id: "a",
          items: [
            { slug: "user-tools", options: { ...opts, iconBg: "url()" } },
          ],
        },
      ]),
    ),
  );
});

test("custom stacks work without GitHub languages and preserve order, shape and color mode", async () => {
  const { technology, technologies } = await import(
    "../src/lib/profile-icon-svg"
  );
  const { available, resetOptions } = await import("../src/lib/model");
  const { renderReadme } = await import("../src/lib/readme");
  const { validStack, parseStack } = await import("../src/lib/stack");
  const i = slugs.indexOf("user-tools");
  const user: Account = {
    kind: "user",
    name: "me",
    displayName: "Me",
    bio: "",
    repos: 0,
    followers: 0,
    following: 0,
    updated: "2026-01-01",
  };
  assert.ok(available(user, i));
  const stack = [
    "React",
    "Next.js",
    "JavaScript",
    "TypeScript",
    "Go",
    "C++",
    "C#",
    "Tailwind CSS",
    "PHP",
    "Java",
    "Docker",
    "Shell",
  ];
  assert.ok(validStack(stack));
  assert.deepEqual(parseStack("React, Vue.js"), ["React", "Vue.js"]);
  assert.equal(parseStack("React,react"), undefined);
  assert.ok(!validStack([...stack, "Figma"]));
  assert.ok(technologies.length > 3500);
  assert.ok(technologies.every((n) => validStack([n]) && !!technology(n).icon));
  assert.equal(technology("Shell").flat, technology("GNU Bash").flat);
  const tools = stack.map(technology);
  for (const tool of tools) assert.ok(tool.flat, tool.name);
  for (const logoMode of ["mono", "brand", "original"] as const) {
    for (const size of Object.keys(sizes) as Size[]) {
      const opts = {
        ...defaults(0),
        stack,
        logoMode,
        size,
        iconShape: "circle" as const,
      };
      const path = imagePath(user.name, i, opts);
      assert.deepEqual(fromQuery(new URL(path, origin).searchParams, i), opts);
      const svg = draw({ ...user, tools }, i, opts);
      assert.equal((svg.match(/<image /g) ?? []).length, 12);
      assert.ok(svg.indexOf(">React<") < svg.indexOf(">Next.js<"));
      assert.doesNotMatch(svg, /NaN|undefined|Infinity|Primary languages/);
      await sharp(Buffer.from(svg)).resize(400).png().toBuffer();
      const draft = parseDraft(
        JSON.stringify([
          {
            kind: "cards",
            id: "one",
            items: [{ slug: "user-tools", options: opts }],
          },
        ]),
      );
      assert.ok(
        renderReadme(user, draft, origin, (j, o) =>
          imagePath(user.name, j, o),
        ).markdown.includes(origin + path),
      );
      assert.equal(
        imagePath(user.name, i, { ...opts, ...resetOptions(5) }),
        "/user/me/tools.svg",
      );
    }
  }
});

test("custom logo links only resolve public GitHub raster files", async (t) => {
  const { githubFile, validStack } = await import("../src/lib/stack");
  const { resolveTechnology } = await import("../src/lib/stack-server");
  const ref = "demo/project/main/assets/mark.png";
  assert.equal(
    githubFile("https://github.com/demo/project/blob/main/assets/mark.png"),
    ref,
  );
  assert.equal(githubFile("https://raw.githubusercontent.com/" + ref), ref);
  for (const bad of [
    "https://example.org/" + ref,
    "../repo/main/a.png",
    ref + "?x=1",
    "demo/project/main/file.svg",
    "demo/project/main/../foo.png",
    ref + "@bad",
  ])
    assert.equal(githubFile(bad), undefined);
  assert.ok(!validStack(["a", "b", "c", "d"].map((n) => n + "@" + ref)));
  const png = await sharp({
    create: { width: 5, height: 5, channels: 4, background: "blue" },
  })
    .png()
    .toBuffer();
  const mock = t.mock.method(
    globalThis,
    "fetch",
    async (url: string, init: RequestInit) => {
      assert.equal(init.redirect, "error");
      assert.equal(url, "https://raw.githubusercontent.com/" + ref);
      return new Response(new Uint8Array(png), {
        headers: { "Content-Type": "image/png" },
      });
    },
  );
  const logo = await resolveTechnology("My tool@" + ref);
  assert.ok(logo.png);
  assert.equal(logo.name, "My tool");
  assert.equal((await resolveTechnology("New name@" + ref)).png, logo.png);
  assert.equal(mock.mock.callCount(), 1);
});
