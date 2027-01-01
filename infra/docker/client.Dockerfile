# Compilación del cliente (Vite) y servicio estático con nginx. Construir desde la raíz.
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /app
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/client/package.json apps/client/
RUN pnpm install --frozen-lockfile --filter @namazu/client...
COPY packages/shared packages/shared
COPY apps/client apps/client
RUN pnpm --filter @namazu/shared build && pnpm --filter @namazu/client build

FROM nginx:1.31-alpine AS runtime
COPY infra/docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/client/dist /usr/share/nginx/html
EXPOSE 80
