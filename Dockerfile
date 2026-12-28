# dayz.shelfwood.co: Astro builds the site from src/ and public/, nginx serves it. Coolify builds this from the repo
# root on push to main and fronts it with TLS. No HEALTHCHECK: Coolify probes itself.
FROM oven/bun:1.3-slim AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
