FROM docker.io/library/node:20-alpine AS builder
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY src/ ./src/

FROM docker.io/library/node:20-alpine AS runtime
RUN addgroup -g 10001 -S appgroup && adduser -u 10001 -S appuser -G appgroup
WORKDIR /app
COPY --from=builder --chown=10001:10001 /app/node_modules ./node_modules
COPY --from=builder --chown=10001:10001 /app/package.json ./package.json
COPY --from=builder --chown=10001:10001 /app/src ./src
ENV NODE_ENV=production
ENV PORT=3001
EXPOSE 3001
USER 10001
CMD ["node", "src/index.js"]
