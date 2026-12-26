FROM oven/bun:1.5.0-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --no-cache
COPY . .
# Better Auth wants these when it loads, also in the build. They do not get into the image: the real
# ones come from the environment of the container.
RUN BETTER_AUTH_URL=http://localhost:3000 \
    BETTER_AUTH_SECRET=not-a-secret-but-only-for-the-build \
    AUTH_GITHUB_ID=only-for-the-build \
    bun run build

FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static .next/static
USER node
EXPOSE 3000
HEALTHCHECK --start-period=60s --start-interval=1s CMD ["wget", "-qO", "/dev/null", "http://127.0.0.1:3000/api/auth/ok"]
CMD ["node", "server.js"]
