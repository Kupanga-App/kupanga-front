# Front Kupanga en production (H2) : construit par la pipeline de livraison (étiquette v1.2.3), servi par nginx
# sans droits root sur le port 8080, derrière le Caddy du serveur (HTTPS, en-têtes de sécurité, compression).

# ── Construction ──────────────────────────────────────────────────────────────────────────────────────────────
FROM node:22.23.5-alpine@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .

# Numéro de version affiché dans Compte et les pages légales ; refusé s'il n'a pas la forme v1.2.3 (ou « dev »)
ARG APP_VERSION=dev
RUN echo "$APP_VERSION" | grep -Eq '^(v[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}|dev)$' \
 && sed -i "s/VERSION_APPLICATION = 'dev'/VERSION_APPLICATION = '$APP_VERSION'/" src/app/core/version/version.ts \
 && grep -q "VERSION_APPLICATION = '$APP_VERSION'" src/app/core/version/version.ts
RUN npx ng build --configuration production

# ── Service des fichiers ──────────────────────────────────────────────────────────────────────────────────────
FROM nginxinc/nginx-unprivileged:1.30.6-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03
ARG APP_VERSION=dev
LABEL org.opencontainers.image.source="https://github.com/Kupanga-App/kupanga-front" \
      org.opencontainers.image.version="${APP_VERSION}"
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY securite.conf /etc/nginx/kupanga-securite.conf
COPY --from=build /app/dist/kupanga-front/browser /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
