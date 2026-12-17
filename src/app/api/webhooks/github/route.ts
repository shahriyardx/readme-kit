import { createHmac, timingSafeEqual } from "node:crypto";
import { project } from "@/lib/access";
import { starEvent } from "@/lib/membership";

export async function POST(req: Request) {
  const key = process.env.GITHUB_WEBHOOK_SECRET;
  if (!key || !process.env.DATABASE_URL)
    return new Response(null, { status: 503 });
  const sig = req.headers.get("x-hub-signature-256") || "";
  if (!/^sha256=[\da-f]{64}$/.test(sig))
    return new Response(null, { status: 401 });
  const raw = Buffer.from(await req.arrayBuffer());
  const expected = createHmac("sha256", key).update(raw).digest();
  if (!timingSafeEqual(expected, Buffer.from(sig.slice(7), "hex")))
    return new Response(null, { status: 401 });
  const event = req.headers.get("x-github-event");
  if (event !== "star") return new Response(null, { status: 204 });
  const delivery = req.headers.get("x-github-delivery");
  // Untrusted JSON: every field is checked below before use.
  let body: {
    action?: unknown;
    repository?: { full_name?: unknown };
    sender?: { id?: unknown };
  } | null;
  try {
    body = JSON.parse(raw.toString());
  } catch {
    return new Response(null, { status: 400 });
  }
  const repository = body?.repository?.full_name;
  if (typeof repository !== "string" || repository.toLowerCase() !== project)
    return new Response(null, { status: 403 });
  const sender = body?.sender?.id;
  const action = body?.action;
  if (
    !delivery ||
    delivery.length > 128 ||
    typeof sender !== "number" ||
    !Number.isSafeInteger(sender) ||
    sender <= 0 ||
    (action !== "created" && action !== "deleted")
  )
    return new Response(null, { status: 400 });
  await starEvent(String(sender), action === "created", delivery);
  return new Response(null, { status: 204 });
}
