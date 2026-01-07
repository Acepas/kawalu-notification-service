# Dockerfile for Bun/Hono service
FROM oven/bun:1 AS base
WORKDIR /app

# Install dependencies
FROM base AS install
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile

# Development stage - for hot reloading
FROM base AS development
COPY --from=install /app/node_modules ./node_modules
COPY . .
CMD ["bun", "run", "dev"]

# Build stage
FROM base AS build
COPY --from=install /app/node_modules ./node_modules
COPY . .
RUN bun run build

# Production stage
FROM base AS production
COPY --from=install /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
USER bun
EXPOSE 3015
CMD ["bun", "run", "src/index.ts"]

