# syntax=docker/dockerfile:1.7
# Bant3 geliştirme imajı. Tüm araçlar (Node, npm, TypeScript, Vitest, ESLint)
# container içinde çalışır; host'a yalnızca Docker Desktop gerekir.
# Production imajı (nginx) ihtiyaç duyulduğunda eklenecek: docs/DECISIONS.md ADR-0006.

ARG NODE_IMAGE=node:24.23.0-bookworm-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f

FROM ${NODE_IMAGE} AS dev
ENV NPM_CONFIG_UPDATE_NOTIFIER=false \
    NPM_CONFIG_FUND=false \
    NPM_CONFIG_AUDIT=false
WORKDIR /app

# Bağımlılıklar imaja da kurulur: ilk açılışta named volume bu içerikle
# doldurulur, sonra entrypoint lock file değişimini takip eder.
COPY --chown=node:node package.json package-lock.json .npmrc ./
RUN --mount=type=cache,target=/root/.npm,sharing=locked \
    npm ci --no-audit --no-fund \
 && sha256sum package-lock.json | cut -d' ' -f1 > node_modules/.bant3-lock-hash \
 && chown -R node:node /app

COPY --chown=node:node scripts/docker-entrypoint.sh /usr/local/bin/bant3-entrypoint
USER node
EXPOSE 5173
ENTRYPOINT ["/usr/local/bin/bant3-entrypoint"]
CMD ["npm", "run", "dev"]
