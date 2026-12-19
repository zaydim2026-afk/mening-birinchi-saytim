# TEZ BOZOR — Railway uchun yagona servis: Express API + Vite build bir domenda.
FROM node:22-alpine AS web
WORKDIR /app/web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM node:22-alpine AS api
WORKDIR /app/server
ENV NODE_ENV=production
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ ./
COPY --from=web /app/web/dist /app/web-dist
# Vite build shu papkadan beriladi, baza esa Railway volume ichida saqlanadi.
ENV WEB_DIST=/app/web-dist
ENV DATA_DIR=/data
EXPOSE 3000
CMD ["node", "src/index.js"]
