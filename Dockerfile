FROM node:18-alpine AS base
WORKDIR /app
COPY package*.json ./

FROM base AS client-builder
COPY client/package*.json ./client/
RUN npm ci --only=production --prefix client
COPY client/ ./client/
RUN cd client && npm run build

FROM base AS server-deps
RUN npm ci --only=production && npm cache clean --force

FROM node:18-alpine AS production
WORKDIR /app

RUN addgroup -g 1001 -S nodejs && \
    adduser -S invoiceapp -u 1001

COPY --from=server-deps /app/node_modules ./node_modules
COPY --from=client-builder /app/client/build ./client/build
COPY server/ ./server/
COPY portfolio.json ./
COPY package*.json ./

RUN chown -R invoiceapp:nodejs /app
USER invoiceapp

EXPOSE 5000

CMD ["node", "server/server.js"]