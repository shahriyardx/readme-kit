import { isAccount, type Source } from "./model";
import type { Technology } from "./stack";

const cache = new Map<string, Promise<Technology>>();
export function getTechnology(item: string) {
  const hit = cache.get(item);
  if (hit) return hit;
  const request = fetch("/api/technologies?" + new URLSearchParams({ item }))
    .then(async (response) => {
      if (!response.ok) throw new Error("Cannot load technology");
      const data: Technology = await response.json();
      if (item.includes("@") && !data.png) cache.delete(item);
      return data;
    })
    .catch((error) => {
      cache.delete(item);
      throw error;
    });
  if (cache.size >= 128) cache.delete(cache.keys().next().value!);
  cache.set(item, request);
  return request;
}
export async function withStack(
  source: Source,
  stack: string[],
): Promise<Source> {
  if (!isAccount(source)) return source;
  const existing = source.projects?.languages ?? [];
  const tools = await Promise.all(
    stack.map(
      (item) =>
        existing.find((x) => x.name === item && x.flat) ?? getTechnology(item),
    ),
  );
  return { ...source, tools };
}
