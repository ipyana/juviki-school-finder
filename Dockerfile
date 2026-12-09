# Runs the JUVIKI Schools site on your own PC.
# Stage 1 builds it with Bun, stage 2 runs only the finished site with Node.

FROM oven/bun:1 AS build
WORKDIR /app

# Install dependencies first so this layer is reused when only code changes.
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# .env is copied too: the publishable backend address it holds is baked into the build.
COPY . .

# Build for a plain Node server instead of Lovable's own hosting target.
ENV NITRO_PRESET=node-server
RUN bun run build

FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

COPY --from=build /app/.output ./.output

EXPOSE 8080
CMD ["node", ".output/server/index.mjs"]
