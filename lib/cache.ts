import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Repository, Source } from "./model";

const directory = join(process.cwd(), ".next", "cache", "bettergh");
const file = (name: string) =>
  join(
    directory,
    createHash("sha256").update(name.toLowerCase()).digest("hex") + ".json",
  );

// Share successful public lookups across server processes and dev reloads.
// Read-only hosts can rely on the process cache alone.
export async function readSnapshot<T extends Source = Repository>(
  name: string,
): Promise<T | undefined> {
  try {
    const r: T = JSON.parse(await readFile(file(name), "utf8"));
    if (
      r.name.toLowerCase() === name.toLowerCase() &&
      Date.now() - Date.parse(r.updated) < 7 * 86400000
    )
      return r;
  } catch {
    return undefined;
  }
}
export async function writeSnapshot(r: Source) {
  try {
    await mkdir(directory, { recursive: true });
    const tmp = join(directory, randomUUID() + ".tmp");
    await writeFile(tmp, JSON.stringify(r));
    await rename(tmp, file(r.name));
  } catch {
    /* Optional on hosts without writable storage. */
  }
}
