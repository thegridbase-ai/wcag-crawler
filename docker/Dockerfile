# AccessPulse in one container: the web app and the scanner on port 3001.
FROM node:22-bookworm-slim AS builder
# better-sqlite3 is compiled when no ready-made build fits.
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@9
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile \
  && pnpm --filter server build \
  && pnpm --filter client build \
  && pnpm --filter server deploy --prod /server

FROM node:22-bookworm-slim
WORKDIR /app
COPY --from=builder /server ./packages/server
COPY --from=builder /app/packages/server/dist ./packages/server/dist
COPY --from=builder /app/packages/client/dist ./packages/client/dist
RUN cd packages/server && npx playwright install --with-deps chromium

ENV NODE_ENV=production
ENV PORT=3001
ENV DATABASE_PATH=/app/packages/server/data/accesspulse.db
# Keeps the memory of a long scan down.
ENV MALLOC_ARENA_MAX=2
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:3001/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "packages/server/dist/index.js"]
