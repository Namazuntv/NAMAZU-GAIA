# Imagen del API (Express). Construir desde la raíz del repositorio.
FROM node:26-alpine AS base
RUN corepack enable
WORKDIR /app

FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
RUN pnpm install --frozen-lockfile --filter @namazu/server... --filter @namazu/shared...
COPY packages/shared packages/shared
COPY apps/server apps/server
RUN pnpm --filter @namazu/shared build && pnpm --filter @namazu/server build

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app/apps/server/dist ./apps/server/dist
COPY --from=build /app/packages/shared/dist ./packages/shared/dist
COPY --from=build /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=build /app/apps/server/package.json ./apps/server/package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/server/node_modules ./apps/server/node_modules
USER node
EXPOSE 4000
CMD ["node", "apps/server/dist/server.js"]
