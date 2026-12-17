import sharp from "sharp";
import { technology } from "./profile-icon-svg";
import { customFile, stackName, type Technology } from "./stack";

const limit = 1024 * 1024;
const files = new Map<
  string,
  { until: number; promise: Promise<string | undefined> }
>();
async function readIcon(file: string) {
  try {
    const res = await fetch("https://raw.githubusercontent.com/" + file, {
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    });
    if (
      !res.ok ||
      !res.body ||
      Number(res.headers.get("content-length")) > limit ||
      !/^image\/(png|jpeg|webp)\b/i.test(res.headers.get("content-type") ?? "")
    ) {
      await res.body?.cancel();
      return;
    }
    const reader = res.body.getReader(),
      parts: Uint8Array[] = [];
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > limit) {
        await reader.cancel();
        return;
      }
      parts.push(value);
    }
    const data = Buffer.concat(parts);
    if (
      !(
        data.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")) ||
        data.readUInt16BE(0) === 0xffd8 ||
        (data.toString("ascii", 0, 4) === "RIFF" &&
          data.toString("ascii", 8, 12) === "WEBP")
      )
    )
      return;
    const png = await sharp(data, { limitInputPixels: 4096 * 4096 })
      .rotate()
      .resize(128, 128, { fit: "inside" })
      .png()
      .toBuffer();
    return png.toString("base64");
  } catch {
    return;
  }
}

export async function resolveTechnology(item: string): Promise<Technology> {
  const name = stackName(item),
    file = customFile(item);
  if (!file) return technology(name);
  let entry = files.get(file);
  if (!entry || entry.until < Date.now()) {
    if (files.size >= 128) files.delete(files.keys().next().value!);
    entry = { until: Date.now() + 3600000, promise: readIcon(file) };
    files.set(file, entry);
  }
  const png = await entry.promise;
  if (!png) entry.until = Math.min(entry.until, Date.now() + 15000);
  return { name, png };
}
