import { createHmac, timingSafeEqual } from "node:crypto";
import { needsStar } from "./access";
import { defaults, imagePath, mix } from "./model";

// Keep existing deployments and previously published embed URLs working.
export function embedKey() {
  return process.env.READMEKIT_SECRET || process.env.BETTERGH_SECRET;
}

// Public README readers have no session. Bind their link to the exact source
// and template, leaving display options editable in Markdown.
export function signature(source: string, index: number) {
  const key = embedKey();
  if (!key || key.length < 32) throw new Error("Missing embed signing key");
  return createHmac("sha256", key)
    .update(
      "bettergh:embed:v1:" + imagePath(source, index, defaults(mix[index])),
    )
    .digest("base64url")
    .slice(0, 24);
}

export function allowedImage(req: Request, source: string, index: number) {
  if (!needsStar(index)) return true;
  const token = new URL(req.url).searchParams.get("sig");
  if (
    !token ||
    !/^[\w-]{24}$/.test(token) ||
    (embedKey()?.length ?? 0) < 32
  )
    return false;
  return timingSafeEqual(
    Buffer.from(token),
    Buffer.from(signature(source, index)),
  );
}
