import { auth } from "../../../lib/auth";
import { premium } from "../../../lib/membership";
import { parseRepo, parseUser, slugs, userCard } from "../../../lib/model";
import { type Access, needsStar } from "../../../lib/access";
import { signature } from "../../../lib/links";

const reply = (data: Access, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

export async function POST(req: Request) {
  if (!auth) return reply({ configured: false });
  if (
    req.headers.get("origin") !==
      new URL(process.env.BETTER_AUTH_URL!).origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return reply({ error: "Check the configured site address." }, 403);
  const headers = req.headers;
  const session = await auth.api.getSession({ headers });
  if (!session) return reply({ configured: true });
  const login = session.user.name;
  const body = await req.json().catch(() => null);
  const name = body?.source;
  const user = typeof name === "string" && parseUser(name);
  if (typeof name !== "string" || (user || parseRepo(name)) !== name)
    return reply({ error: "Invalid image source." }, 400);
  try {
    const starred = await premium(session.user.id, async (accountId) => {
      const { accessToken } = await auth!.api.getAccessToken({
        headers,
        body: { accountId },
      });
      if (!accessToken) throw new Error("Missing GitHub access token");
      return accessToken;
    });
    if (!starred) return reply({ configured: true, login, starred: false });
    const signatures: Record<string, string> = {};
    slugs.forEach((slug, index) => {
      if (needsStar(index) && userCard(index) === !!user)
        signatures[slug] = signature(name, index);
    });
    return reply({ configured: true, login, starred: true, signatures });
  } catch {
    return reply(
      {
        configured: true,
        login,
        error: "GitHub couldn’t verify your star. Try again shortly.",
      },
      503,
    );
  }
}
