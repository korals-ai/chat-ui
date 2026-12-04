# Built from this folder: docker build --build-arg VERSION=<release> \
#   --build-arg PREVIOUS_IMAGE=no-previous -t web .
#
# The image whose hashed assets this one keeps serving: the previous release,
# or `no-previous` for a build that follows none.
ARG PREVIOUS_IMAGE

FROM nginx:alpine AS no-previous

# nginx.org's packages carry no brotli module; Alpine's do (nginx-mod-http-
# brotli), so the server is Alpine's nginx. The official image's entrypoint,
# which runs /docker-entrypoint.d/*.sh before nginx, is taken from it as is.
FROM nginx:alpine AS official-nginx

FROM ${PREVIOUS_IMAGE} AS previous

FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm npm ci

COPY . ./
ARG VERSION
ENV NODE_OPTIONS=--max-old-space-size=4096
RUN test -n "$VERSION" || { echo "build with --build-arg VERSION=<release>" >&2; exit 1; }; \
    BUILD_VERSION="$VERSION" npm run build

FROM alpine:3.24

RUN apk add --no-cache nginx nginx-mod-http-brotli \
    && rm /etc/nginx/http.d/default.conf \
    && ln -sf /dev/stdout /var/log/nginx/access.log \
    && ln -sf /dev/stderr /var/log/nginx/error.log
COPY --from=official-nginx /docker-entrypoint.sh /docker-entrypoint.sh

COPY --from=builder /app/dist /usr/share/nginx/html
RUN --mount=type=bind,from=previous,source=/usr/share/nginx,target=/previous \
    --mount=type=bind,source=retain-assets.sh,target=/retain-assets.sh \
    sh /retain-assets.sh /previous /usr/share/nginx 259200 "$(date +%s)"
COPY nginx.conf /etc/nginx/http.d/default.conf
COPY nginx-pages/ /etc/nginx/chat-ui-pages/
COPY docker-entrypoint.d/ /docker-entrypoint.d/
RUN chmod +x /docker-entrypoint.d/*.sh

EXPOSE 80
STOPSIGNAL SIGQUIT
ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
