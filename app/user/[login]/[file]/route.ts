import { resolveTechnology } from "@/lib/stack-server";
import { allowedImage } from "../../../../lib/links";
import { account } from "../../../../lib/account";
import { available, fromQuery, slugs } from "../../../../lib/model";
import { draw } from "../../../../lib/draw";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ login: string; file: string }> },
) {
  const { login, file } = await ctx.params;
  const index = slugs.findIndex((s) => s + ".svg" === "user-" + file);
  if (index < 0) return new Response("Unknown profile card", { status: 404 });
  if (!allowedImage(req, login, index))
    return new Response(
      "Open ReadmeKit to unlock this design and copy its signed embed.",
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  const result = await account(login);
  if ("error" in result)
    return new Response(result.error, { status: result.status });
  if (!available(result.data, index))
    return new Response("Profile data unavailable", { status: 404 });
  const options = fromQuery(new URL(req.url).searchParams, index);
  const source = options.stack
    ? {
        ...result.data,
        tools: await Promise.all(options.stack.map(resolveTechnology)),
      }
    : result.data;
  const svg = draw(source, index, options);
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control":
        "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy":
        "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; sandbox",
    },
  });
}
