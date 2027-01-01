# JUVIKI Schools: builds the public website and the staff portal, then runs each with Node.
# The "tools" stage keeps the source and dependencies for migrations and admin scripts.

FROM oven/bun:1 AS tools
WORKDIR /app

# Install dependencies first so this layer is reused when only code changes.
COPY package.json bun.lock bunfig.toml ./
COPY packages/core/package.json packages/core/
COPY apps/portal/package.json apps/portal/
RUN bun install --frozen-lockfile

COPY . .

# Build for a plain Node server instead of Lovable's hosting target.
ENV NITRO_PRESET=node-server
RUN bun run build && bun run build:portal

# The public website (juvikischools.ac.tz and the school subdomains).
FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV UPLOAD_DIR=/app/data/uploads

COPY --from=tools /app/.output ./.output
RUN mkdir -p /app/data/uploads && chown -R node:node /app/data
USER node

EXPOSE 8080
CMD ["node", ".output/server/index.mjs"]

# Which city an internet address is probably in, for sign-in emails: DB-IP's free city list
# (CC BY 4.0, https://db-ip.com). Kept on the server so addresses are never sent elsewhere.
# To refresh it, put in a newer version and its checksum.
FROM oven/bun:1 AS geo
WORKDIR /geo
ENV GEO_VERSION=2.3.2026060513
ENV GEO_SHA256=9132063b8ee6030cc1652a05f9523b940076f7f44bfd254ca6e47fb2a3953475
RUN bun -e 'await Bun.write("geo.tgz", await fetch(`https://registry.npmjs.org/@ip-location-db/dbip-city-mmdb/-/dbip-city-mmdb-${process.env.GEO_VERSION}.tgz`))' \
  && echo "$GEO_SHA256  geo.tgz" | sha256sum -c - \
  && tar -xzf geo.tgz --strip-components=1 package/dbip-city-ipv4.mmdb package/DBIP-LICENSE \
  && rm geo.tgz

# The staff portal (portal.juvikischools.ac.tz).
FROM node:22-slim AS portal
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV UPLOAD_DIR=/app/data/uploads
ENV GEO_CITY_DB=/app/geo/dbip-city-ipv4.mmdb

COPY --from=tools /app/apps/portal/.output ./.output
COPY --from=geo /geo ./geo
RUN mkdir -p /app/data/uploads && chown -R node:node /app/data
USER node

EXPOSE 8080
CMD ["node", ".output/server/index.mjs"]
