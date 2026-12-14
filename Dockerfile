# dayz.shelfwood.co: the static DayZ guides site in public/, served by nginx. Coolify builds this from the repo
# root on push to main and fronts it with TLS. The site is built locally (bun site/build.ts, plus
# moon/tools/build-map.ts which needs the @Moon PBOs) and committed. No HEALTHCHECK: Coolify probes itself.
FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY public/ /usr/share/nginx/html/
EXPOSE 80
