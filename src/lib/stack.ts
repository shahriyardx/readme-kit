export const stackLimit = 12;
export const customLimit = 3;
export type Technology = {
  name: string;
  icon?: string;
  flat?: string;
  brand?: string;
  png?: string;
};
export type LogoMode = "mono" | "brand" | "original";

// Names are stored in drafts and embed URLs. Custom artwork uses a public
// GitHub file reference, never arbitrary URLs, markup or binary in the link.
export function stackName(value: string) {
  return value.split("@")[0];
}
export function customFile(value: string) {
  const file = value.split("@")[1];
  if (
    !file ||
    file.length > 180 ||
    !/^[a-z\d-]+\/[a-z\d_.-]+\/[a-z\d_.-]+\/(?:[a-z\d_.-]+\/)*[a-z\d_.-]+\.(?:png|jpe?g|webp)$/i.test(
      file,
    ) ||
    file.split("/").some((part) => part === "." || part === "..")
  )
    return;
  return file;
}
export function githubFile(url: string) {
  const file = url
    .trim()
    .replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\//i, "$1/")
    .replace(/^https:\/\/raw\.githubusercontent\.com\//i, "");
  if (file.includes("@")) return;
  return customFile("logo@" + file);
}
export function validStack(value: unknown): value is string[] {
  if (!Array.isArray(value) || !value.length || value.length > stackLimit)
    return false;
  const labels = new Set<string>();
  let files = 0;
  return value.every((item) => {
    if (typeof item !== "string") return false;
    const [label, file, ...rest] = item.split("@");
    const key = label.toLowerCase();
    if (
      !label ||
      label.trim() !== label ||
      label.length > 32 ||
      // biome-ignore lint/suspicious/noControlCharactersInRegex: strips control characters from untrusted text.
      /[,<>\x00-\x1f]/.test(label) ||
      labels.has(key) ||
      rest.length
    )
      return false;
    labels.add(key);
    return file === undefined || (!!customFile(item) && ++files <= customLimit);
  });
}
export function parseStack(value: string | null) {
  const items = value?.split(",").map((x) => x.trim());
  return validStack(items) ? items : undefined;
}
