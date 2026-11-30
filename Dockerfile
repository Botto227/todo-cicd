# ---------- Étape 1 : installer les dépendances de production ----------
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
# npm ci = installation reproductible à partir du package-lock.json
RUN npm ci --omit=dev

# ---------- Étape 2 : image finale, légère ----------
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production

# Version injectée au build par le pipeline CD (docker build --build-arg APP_VERSION=...)
ARG APP_VERSION=dev
ENV APP_VERSION=${APP_VERSION}

COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY public ./public

# Sécurité : on ne tourne pas en root
USER node

EXPOSE 3000

# Docker vérifie tout seul que l'appli répond
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "src/server.js"]
