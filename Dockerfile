# API-only fallback image. The web frontend remains hosted on Vercel.
FROM node:24-bookworm-slim AS base
WORKDIR /app
ENV PUPPETEER_SKIP_DOWNLOAD=true
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/eslint-config/package.json packages/eslint-config/package.json
COPY packages/tsconfig/package.json packages/tsconfig/package.json

FROM base AS build
RUN npm ci --workspace=@promptforge/api --include-workspace-root=false --no-audit --no-fund
COPY apps/api/ apps/api/
COPY packages/ packages/
RUN npm run build --workspace=@promptforge/api

FROM base AS deps
RUN npm ci --workspace=@promptforge/api --include-workspace-root=false --omit=dev --no-audit --no-fund && npm cache clean --force

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production PORT=3001 NODE_OPTIONS=--max-old-space-size=144 PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium PUPPETEER_SKIP_DOWNLOAD=true
RUN apt-get update && apt-get install -y --no-install-recommends chromium fonts-liberation ca-certificates redis-server && rm -rf /var/lib/apt/lists/*
COPY --from=deps --chown=node:node /app/ /app/
COPY --from=build --chown=node:node /app/apps/api/dist/ /app/apps/api/dist/
COPY --chown=node:node packages/shared/ /app/packages/shared/
COPY --chown=node:node AgentPrompt/ /app/AgentPrompt/
COPY --chown=node:node scripts/fallback-container-start.sh /app/fallback-container-start.sh
RUN mkdir -p /app/uploads/avatars /app/exports && chown -R node:node /app/uploads /app/exports
USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["bash","/app/fallback-container-start.sh"]
