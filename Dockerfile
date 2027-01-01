# The site and its live data in one container, for Coolify or any other Docker host. See docs/docker.md.
FROM node:26-alpine

WORKDIR /app
COPY src ./src
COPY public ./public
COPY docker/server.mjs ./docker/server.mjs

ENV NODE_ENV=production PORT=8080
USER node
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -q -O /dev/null http://127.0.0.1:8080/robots.txt || exit 1
CMD ["node", "docker/server.mjs"]
