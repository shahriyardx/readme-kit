import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "./db";
import * as schema from "./schema";

export const configured = !!(
  process.env.DATABASE_URL &&
  process.env.BETTER_AUTH_URL &&
  (process.env.BETTER_AUTH_SECRET?.length ?? 0) >= 32 &&
  process.env.GITHUB_CLIENT_ID &&
  process.env.GITHUB_CLIENT_SECRET &&
  process.env.GITHUB_WEBHOOK_SECRET &&
  (process.env.BETTERGH_SECRET?.length ?? 0) >= 32
);
export const auth = configured
  ? betterAuth({
      appName: "BetterGH",
      database: drizzleAdapter(db, { provider: "pg", schema }),
      account: { encryptOAuthTokens: true, accountLinking: { enabled: false } },
      socialProviders: {
        github: {
          clientId: process.env.GITHUB_CLIENT_ID!,
          clientSecret: process.env.GITHUB_CLIENT_SECRET!,
          mapProfileToUser: (profile) => ({ name: profile.login }),
        },
      },
    })
  : null;
