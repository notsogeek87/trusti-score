# Image du site TrustiScore pour Hyperfluid : pages statiques + API Express (backend/).
# Construite par .github/workflows/hyperfluid-image.yml, déployée via hyperfluid.toml.

# --- Dépendances ---
FROM node:22-alpine AS deps
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# --- Image finale ---
FROM node:22-alpine
ENV NODE_ENV=production PORT=3000
ENV GEO_BLOCK_COUNTRIES=CN,HK,SG
WORKDIR /app
# Versions minimales corrigées selon le rapport Hyperfluid.
RUN apk upgrade --no-cache \
 && apk add --no-cache \
      'libcrypto3>=3.5.10-r0' 'libssl3>=3.5.10-r0' \
      'busybox>=1.37.0-r32' 'busybox-binsh>=1.37.0-r32' 'ssl_client>=1.37.0-r32' \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx \
           /opt/yarn-* /usr/local/bin/yarn /usr/local/bin/yarnpkg
COPY --from=deps /app/backend/node_modules ./backend/node_modules
COPY backend/package.json backend/server.js backend/app-pages.js backend/geo-block.js ./backend/
COPY backend/catalogue.json* backend/seed-config.json* ./backend/
# Pages publiques uniquement (pas les .md, scripts ni exemples de config)
COPY *.html robots.txt llms.txt sitemap.xml ./public/
# Versions traduites (voir docs/guides/traduction.md)
COPY en ./public/en
COPY de ./public/de
COPY es ./public/es
COPY it ./public/it
COPY nl ./public/nl
COPY pl ./public/pl
COPY pt ./public/pt
COPY articles ./public/articles
COPY scripts/article-share.mjs ./scripts/article-share.mjs
RUN node scripts/article-share.mjs public/articles
COPY scripts/canonical-links.mjs ./scripts/canonical-links.mjs
RUN node scripts/canonical-links.mjs public
COPY assets ./public/assets
# Mention « Hébergé en France par Hyperfluid » (script + logo récupéré par le workflow)
COPY deploy/hyperfluid/hosting.js ./public/assets/hosting.js
COPY deploy/hyperfluid/*.svg ./public/assets/hosting/
# server.js lit aussi ../assets/config.json (configuration par défaut)
RUN ln -s /app/public/assets /app/assets
USER node
EXPOSE 3000
CMD ["node", "backend/server.js"]
