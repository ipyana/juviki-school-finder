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

# The staff portal (portal.juvikischools.ac.tz).
FROM node:22-slim AS portal
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV UPLOAD_DIR=/app/data/uploads

COPY --from=tools /app/apps/portal/.output ./.output
RUN mkdir -p /app/data/uploads && chown -R node:node /app/data
USER node

EXPOSE 8080
CMD ["node", ".output/server/index.mjs"]
