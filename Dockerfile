# syntax=docker/dockerfile:1

# Base images pinned by digest (multi-arch index); Renovate keeps them current.
# The node image must match .node-version, which CI reads.

# ---------- builder ----------
FROM node:26-slim@sha256:e4db4c914bf8ad241bd24804fc25d272d89bad97e68cdc8a1414862790a02c39 AS builder

WORKDIR /app

# Dependency layer (cached until package.json or package-lock.json change).
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci

# Only what the Vite build reads. Its output is dist/; the VITE_* values are
# not baked in (env.sh injects them at container start).
COPY index.html vite.config.ts tsconfig*.json ./
COPY src/ src/
COPY public/ public/
RUN npm run build \
 && chmod -R a+rX dist

# ---------- runtime ----------
FROM nginx:1.31@sha256:600f7cd45e27aa13e9304c834ab7c1b0ff39df85ee1dcc5087955455d77bc83b AS runtime

ARG NAME=web-component-library
ARG REPO=https://github.com/io-market-AG/Docker-wc-library
LABEL org.opencontainers.image.title="${NAME}" \
      org.opencontainers.image.source="${REPO}"

RUN groupadd -g 10001 appuser \
 && useradd -u 10001 -g 10001 -M -s /usr/sbin/nologin appuser

# Own nginx.conf instead of the image's default server: pid and temp files in
# /tmp, no `user` directive (nginx is not started as root).
COPY --chmod=0644 nginx.conf /etc/nginx/nginx.conf
RUN rm /etc/nginx/conf.d/default.conf

# Static files stay root-owned (read-only for the app user).
COPY --from=builder /app/dist /usr/share/nginx/html

# The image's entrypoint runs /docker-entrypoint.d/*.sh before starting nginx
# (default CMD) and aborts if one fails. env.sh writes env-config.js and
# OidcTrustedDomains.js from the VITE_* environment to /tmp/runtime-config.
COPY --chmod=0755 env.sh /docker-entrypoint.d/40-env-config.sh

# Numeric so Kubernetes can verify runAsNonRoot without a runAsUser override.
USER 10001:10001

# Serves the library on 3000 under /wc/. Works with a read-only root
# filesystem; /tmp must be writable (emptyDir).
EXPOSE 3000
