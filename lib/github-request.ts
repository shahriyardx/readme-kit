export class Missing extends Error {}
export const github = "https://github.com/";
export const api = "https://api.github.com/";
export async function read(url: string, accept = "application/json") {
  const headers: Record<string, string> = {
    Accept: accept,
    "User-Agent": "ReadmeKit",
  };
  if (url.startsWith(api)) {
    headers.Accept = "application/vnd.github+json";
    headers["X-GitHub-Api-Version"] = "2026-03-10";
    if (process.env.GITHUB_TOKEN)
      headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
  }
  const request = () =>
    fetch(url, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(6500),
    });
  let res = await request();
  if (res.status === 202 || res.status >= 500) {
    await new Promise((resolve) => setTimeout(resolve, 450));
    res = await request();
  }
  if (res.status === 404) throw new Missing();
  if (res.status !== 200) throw new Error("Data unavailable");
  return res;
}
export const json = async (url: string) => (await read(url)).json();
