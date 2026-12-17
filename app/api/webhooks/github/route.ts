import { createHmac, timingSafeEqual } from "node:crypto";
import { project } from "../../../../lib/access";
import { starEvent } from "../../../../lib/membership";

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
  let body;
  try {
    body = JSON.parse(raw.toString());
  } catch {
    return new Response(null, { status: 400 });
  }
  if (
    typeof body?.repository?.full_name !== "string" ||
    body.repository.full_name.toLowerCase() !== project
  )
    return new Response(null, { status: 403 });
  if (
    !delivery ||
    delivery.length > 128 ||
    !Number.isSafeInteger(body.sender?.id) ||
    body.sender.id <= 0 ||
    !["created", "deleted"].includes(body.action)
  )
    return new Response(null, { status: 400 });
  await starEvent(String(body.sender.id), body.action === "created", delivery);
  return new Response(null, { status: 204 });
}
