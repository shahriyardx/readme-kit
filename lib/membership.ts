import { and, eq } from "drizzle-orm";
import { project } from "./access";
import { db } from "./db";
import { account, deliveries, membership } from "./schema";

async function firstStarCheck(token: string) {
  const response = await fetch(
    "https://api.github.com/user/starred/" + project,
    {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + token,
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    },
  );
  if (response.status === 204) return true;
  if (response.status === 404) return false;
  throw new Error("GitHub star lookup failed");
}

export async function premium(
  userId: string,
  githubToken: (id: string) => Promise<string>,
) {
  const match = and(
    eq(account.userId, userId),
    eq(account.providerId, "github"),
  );
  const [cached] = await db
    .select({ id: account.id, starred: membership.starred })
    .from(account)
    .leftJoin(membership, eq(account.accountId, membership.githubId))
    .where(match);
  if (!cached) throw new Error("Missing linked GitHub account");
  if (cached.starred !== null) return cached.starred;
  // Better Auth may need a separate pooled connection to decrypt the token.
  // Request it before opening a transaction so cold logins can't exhaust the pool.
  const token = await githubToken(cached.id);
  // Serialize cold lookups across tabs. A webhook may arrive before signup
  // or during the initial fetch, so never overwrite its result here.
  return db.transaction(async (tx) => {
    const [github] = await tx
      .select({ id: account.id, githubId: account.accountId })
      .from(account)
      .where(eq(account.id, cached.id))
      .for("update");
    if (!github) throw new Error("Missing linked GitHub account");
    const matchId = eq(membership.githubId, github.githubId);
    const [current] = await tx.select().from(membership).where(matchId);
    if (current) return current.starred;
    const starred = await firstStarCheck(token);
    const inserted = await tx
      .insert(membership)
      .values({ githubId: github.githubId, starred })
      .onConflictDoNothing()
      .returning();
    return inserted.length
      ? starred
      : (await tx.select().from(membership).where(matchId))[0].starred;
  });
}

export async function starEvent(
  githubId: string,
  starred: boolean,
  delivery: string,
) {
  return db.transaction(async (tx) => {
    const inserted = await tx
      .insert(deliveries)
      .values({ id: delivery, githubId })
      .onConflictDoNothing()
      .returning();
    if (!inserted.length) return;
    await tx
      .insert(membership)
      .values({ githubId, starred })
      .onConflictDoUpdate({
        target: membership.githubId,
        set: { starred, updatedAt: new Date() },
      });
  });
}
