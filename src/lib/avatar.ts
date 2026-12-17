import sharp from "sharp";

// Make each exported image self-contained. Only request GitHub-hosted avatars.
export async function avatar(url: string | undefined, size = 96) {
  if (!url) return undefined;
  try {
    const source = new URL(url);
    if (
      source.origin !== "https://avatars.githubusercontent.com" ||
      !/^\/(u|in)\/\d+$/.test(source.pathname)
    )
      return undefined;
    source.searchParams.set("s", String(size));
    const response = await fetch(source, {
      redirect: "error",
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (
      !response.ok ||
      !response.headers.get("content-type")?.startsWith("image/")
    )
      return undefined;
    const data = await sharp(await response.arrayBuffer(), {
      limitInputPixels: 2048 * 2048,
    })
      .resize(size, size)
      .png({ palette: true, colors: 128 })
      .toBuffer();
    return data.toString("base64");
  } catch {
    return undefined;
  }
}
