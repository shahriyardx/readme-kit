FROM node:22-alpine AS build
# Bun installs and runs scripts; Node still runs Next.js, as in production.
COPY --from=oven/bun:1-alpine /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
# Read at build time: the sponsor link is inlined into the browser bundle,
# and the site URL makes absolute links for social previews and the sitemap.
ARG NEXT_PUBLIC_SPONSOR_URL=
ARG BETTER_AUTH_URL=http://localhost:3000
ENV BETTER_AUTH_URL=$BETTER_AUTH_URL
ENV NEXT_PUBLIC_SPONSOR_URL=$NEXT_PUBLIC_SPONSOR_URL
RUN bun run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
# The server bundles drizzle-orm, so copy it whole for the migration step.
COPY --from=build --chown=node:node /app/node_modules/drizzle-orm ./node_modules/drizzle-orm
COPY --from=build --chown=node:node /app/drizzle ./drizzle
COPY --from=build --chown=node:node /app/scripts/migrate.mjs ./migrate.mjs
USER node
EXPOSE 3000
CMD ["sh", "-c", "node migrate.mjs && exec node server.js"]
