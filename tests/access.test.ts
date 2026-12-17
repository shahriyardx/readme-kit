import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID, randomInt } from "node:crypto";
import { needsStar, project, starDesigns } from "../src/lib/access";
import { allowedImage, signature } from "../src/lib/links";
import { userCard, slugs } from "../src/lib/model";

const origin = "http://localhost:3000";
const secret = () => randomBytes(32).toString("hex");
test("published BetterGH embeds survive the ReadmeKit rename", () => {
  const city = slugs.indexOf("city");
  const req = new Request(origin + "/?sig=cMFSJaj5m8pjWaPCvxdLKv3q");
  const env = process.env;
  try {
    process.env = {
      ...env,
      READMEKIT_SECRET: "",
      BETTERGH_SECRET: "0123456789abcdef0123456789abcdef",
    };
    assert.ok(allowedImage(req, "example/code", city));
    process.env.READMEKIT_SECRET = process.env.BETTERGH_SECRET;
    delete process.env.BETTERGH_SECRET;
    assert.ok(allowedImage(req, "example/code", city));
  } finally {
    process.env = env;
  }
});

test("free routes stay public and premium links are scoped to a source and template", () => {
  process.env.READMEKIT_SECRET = secret();
  const req = (token = "") => new Request(origin + "/?sig=" + token);
  const city = slugs.indexOf("city");
  const sig = signature("example/code", city);
  assert.equal(starDesigns.size, Math.round(slugs.length * 0.8));
  assert.equal(
    slugs.filter((_, i) => !userCard(i) && !needsStar(i)).length,
    13,
  );
  assert.equal(slugs.filter((_, i) => userCard(i) && !needsStar(i)).length, 10);
  for (const i of slugs.keys()) {
    const name = userCard(i) ? "example" : "example/code";
    assert.equal(allowedImage(req(), name, i), !needsStar(i), slugs[i]);
    assert.ok(allowedImage(req(signature(name, i)), name, i));
  }
  assert.ok(allowedImage(req(), "example/code", slugs.indexOf("stars")));
  assert.ok(allowedImage(req(sig), "example/code", city));
  assert.ok(!allowedImage(req(), "example/code", city));
  assert.ok(!allowedImage(req(sig), "other/code", city));
  assert.ok(!allowedImage(req(sig), "example/code", slugs.indexOf("snake")));
  assert.ok(!allowedImage(req(sig), "example", slugs.indexOf("user-city")));
});

test(
  "Better Auth sign-in, first lookup and signed webhook lifecycle",
  {
    skip:
      !process.env.TEST_DATABASE_URL &&
      "Set TEST_DATABASE_URL to a migrated test PostgreSQL database",
  },
  async (t) => {
    Object.assign(process.env, {
      BETTER_AUTH_SECRET: secret(),
      READMEKIT_SECRET: secret(),
      BETTER_AUTH_URL: origin,
      GITHUB_CLIENT_ID: "test-id",
      GITHUB_CLIENT_SECRET: secret(),
      GITHUB_WEBHOOK_SECRET: secret(),
      DATABASE_URL: process.env.TEST_DATABASE_URL,
    });
    const { auth } = await import("../src/lib/auth");
    const { POST: access } = await import("../src/app/api/access/route");
    const { POST: hook } = await import("../src/app/api/webhooks/github/route");
    const { db } = await import("../src/lib/db");
    const { user, deliveries, membership } = await import("../src/lib/schema");
    const { inArray } = await import("drizzle-orm");
    const ids = Array.from({ length: 4 }, () => randomInt(10 ** 11, 10 ** 12));
    const emails = ids.map((id) => id + "@readmekit.invalid");
    t.after(async () => {
      await db.delete(user).where(inArray(user.email, emails));
      await db
        .delete(membership)
        .where(inArray(membership.githubId, ids.map(String)));
      await db
        .delete(deliveries)
        .where(inArray(deliveries.githubId, ids.map(String)));
      await db.$client.end();
    });
    assert.ok(auth);
    const webhook = async (
      index: number,
      action: string,
      delivery: string = randomUUID(),
      repo = project,
      secret = process.env.GITHUB_WEBHOOK_SECRET!,
    ) => {
      const body = JSON.stringify({
        repository: { full_name: repo },
        sender: { id: ids[index] },
        action,
      });
      const signature = createHmac("sha256", secret).update(body).digest("hex");
      const response = await hook(
        new Request(origin + "/api/webhooks/github", {
          method: "POST",
          body,
          headers: {
            "x-github-event": "star",
            "x-github-delivery": delivery,
            "x-hub-signature-256": "sha256=" + signature,
          },
        }),
      );
      return response.status;
    };
    let index = 0,
      lookups = 0;
    t.mock.method(
      globalThis,
      "fetch",
      async (arg: URL | string | Request, init?: RequestInit) => {
        const url = String(arg instanceof Request ? arg.url : arg);
        if (url === "https://github.com/login/oauth/access_token")
          return Response.json({
            access_token: "mock-token",
            token_type: "bearer",
            scope: "read:user,user:email",
          });
        if (url === "https://api.github.com/user")
          return Response.json({
            id: ids[index],
            login: "tester" + index,
            email: emails[index],
          });
        if (url === "https://api.github.com/user/emails")
          return Response.json([
            { email: emails[index], verified: true, primary: true },
          ]);
        if (url === "https://api.github.com/user/starred/" + project) {
          assert.equal(
            new Headers(init?.headers).get("authorization"),
            "Bearer mock-token",
          );
          lookups++;
          if (index === 2) await webhook(index, "deleted");
          return new Response(null, { status: index === 1 ? 404 : 204 });
        }
        throw new Error("Unexpected outbound request");
      },
    );
    function cookies(res: Response) {
      return res.headers
        .getSetCookie()
        .map((v) => v.split(";")[0])
        .join("; ");
    }
    async function login(i: number) {
      index = i;
      const start = await auth!.handler(
        new Request(origin + "/api/auth/sign-in/social", {
          method: "POST",
          headers: { "content-type": "application/json", origin },
          body: JSON.stringify({
            provider: "github",
            callbackURL: "/?auth=ok",
          }),
        }),
      );
      assert.equal(start.status, 200);
      const state = new URL((await start.json()).url).searchParams.get("state");
      assert.ok(state);
      const result = await auth!.handler(
        new Request(
          origin + "/api/auth/callback/github?code=test&state=" + state,
          { headers: { cookie: cookies(start) } },
        ),
      );
      assert.match(result.headers.get("location") || "", /auth=ok/);
      return cookies(result);
    }
    async function status(cookie: string, source = "test/repo") {
      const res = await access(
        new Request(origin + "/api/access", {
          method: "POST",
          headers: { cookie, origin, "content-type": "application/json" },
          body: JSON.stringify({ source }),
        }),
      );
      assert.equal(res.status, 200);
      return res.json();
    }
    assert.equal((await status("")).starred, undefined);
    assert.equal(
      await webhook(0, "created", randomUUID(), project, "incorrect"),
      401,
    );
    assert.equal(
      await webhook(0, "created", randomUUID(), "other/project"),
      403,
    );
    const old = randomUUID();
    assert.equal(await webhook(0, "created", old), 204);
    const pre = await login(0);
    assert.equal(
      (await status(pre)).signatures.city,
      signature("test/repo", slugs.indexOf("city")),
    );
    assert.equal(
      (await status(pre, "tester0")).signatures["user-garden"],
      signature("tester0", slugs.indexOf("user-garden")),
    );
    await webhook(0, "deleted");
    await webhook(0, "created", old);
    assert.equal((await status(pre)).starred, false);
    await webhook(0, "created");
    assert.equal((await status(pre)).starred, true);
    assert.equal(lookups, 0);

    const first = await login(1);
    const concurrent = await Promise.all([
      status(first),
      status(first),
      status(first),
    ]);
    assert.ok(concurrent.every((r) => r.starred === false));
    await webhook(1, "created");
    assert.equal((await status(first)).starred, true);
    await webhook(1, "deleted");
    assert.equal((await status(await login(1))).starred, false);
    assert.equal(lookups, 1);
    assert.equal(
      (await status(await login(2))).starred,
      false,
      "webhook wins a concurrent API response",
    );
    assert.equal((await status(await login(3))).starred, true);
    assert.equal(lookups, 3);
  },
);
