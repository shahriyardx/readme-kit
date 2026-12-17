import { logoSVG } from "@/lib/profile-icon-svg";
import { type Network, networks } from "@/lib/profile-icons";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ file: string }> },
) {
  const { file } = await ctx.params;
  const platform = file.endsWith(".svg") ? file.slice(0, -4) : "";
  if (platform !== "tech" && !Object.hasOwn(networks, platform))
    return new Response("Unknown icon", { status: 404 });
  const query = new URL(req.url).searchParams;
  const name = query.get("name")?.trim();
  const style = query.get("style") ?? "badge";
  if (
    !name ||
    name.length > 512 ||
    !(
      style === "mono" ||
      style === "icons" ||
      style === "badge" ||
      style === "dark"
    )
  )
    return new Response("Invalid icon", { status: 400 });
  return new Response(
    logoSVG(
      name,
      style,
      platform === "tech" ? undefined : (platform as Network),
    ),
    {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=86400, s-maxage=604800",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    },
  );
}
