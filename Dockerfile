# syntax=docker/dockerfile:1
# Hosted Streamable HTTP image. Headless Chrome is NOT included: hosted mode uses the AliExpress API + plain fetch.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
# TypeScript 7 ships its compiler as an optional platform package, so optional deps are needed to build.
RUN npm ci --no-audit --no-fund
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev --omit=optional

FROM node:22-slim
ENV NODE_ENV=production MCP_TRANSPORT=http HOST=0.0.0.0 PORT=8080 HEADLESS=off CACHE_DIR=/tmp/asm-cache
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json LICENSE README.md ./
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/server.js", "--http"]
