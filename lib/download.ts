import { withStack } from "./stack-client";
import { available, slugs, type Source, type Options } from "./model";
import { draw } from "./draw";
export type Format = "svg" | "png";

export function imageURL(svg: string) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
async function encode(svg: string, format: Format) {
  if (format === "svg") return new TextEncoder().encode(svg);
  const img = new Image();
  img.src = imageURL(svg.replace(/<animate [^>]*\/>/g, ""));
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(img, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("Could not generate PNG");
  return new Uint8Array(await blob.arrayBuffer());
}
export async function download(
  r: Source,
  options: Options[],
  format: Format,
  index: number | undefined,
  partner: number | undefined,
  include: (index: number) => boolean,
) {
  if (
    (index !== undefined && !include(index)) ||
    (partner !== undefined && !include(partner))
  )
    throw new Error("Locked design");
  const basename = r.name.replace("/", "-");
  const read = async (i: number) => {
    const o = options[i];
    const source = o.stack ? await withStack(r, o.stack) : r;
    return encode(draw(source, i, o), format);
  };
  let blob: Blob, filename: string;
  if (index !== undefined && partner === undefined) {
    blob = new Blob([await read(index)], {
      type: format === "svg" ? "image/svg+xml" : "image/png",
    });
    filename =
      basename + "-" + slugs[index].replace(/^user-/, "") + "." + format;
  } else {
    const { zipSync } = await import("fflate");
    const files: [string, Uint8Array][] = [];
    // Keep only one full-size canvas active during batch exports.
    for (const [i, slug] of slugs.entries()) {
      if (partner !== undefined && i !== partner && i !== index) continue;
      if (include(i) && available(r, i))
        files.push([slug.replace(/^user-/, "") + "." + format, await read(i)]);
    }
    blob = new Blob([new Uint8Array(zipSync(Object.fromEntries(files)))], {
      type: "application/zip",
    });
    filename =
      basename + (partner !== undefined ? "-pair-" : "-") + format + ".zip";
  }
  const url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
