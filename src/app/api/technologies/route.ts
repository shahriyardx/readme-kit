import { technologies } from "@/lib/profile-icon-svg";
import { validStack } from "@/lib/stack";
import { resolveTechnology } from "@/lib/stack-server";

export async function GET(req: Request) {
  const item = new URL(req.url).searchParams.get("item");
  if (item !== null && !validStack([item]))
    return new Response("Invalid technology", { status: 400 });
  const data = item === null ? technologies : await resolveTechnology(item);
  const failed = !Array.isArray(data) && item?.includes("@") && !data.png;
  return Response.json(data, {
    headers: {
      "Cache-Control": failed
        ? "no-store"
        : "public,max-age=3600,s-maxage=86400",
    },
  });
}
