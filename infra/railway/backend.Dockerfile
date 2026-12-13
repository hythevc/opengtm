# syntax=docker/dockerfile:1
# Railway build of the Go backend, from the repository root. Railway supports neither named build
# contexts nor cache mounts without its own id prefix, which apps/backend-go/Dockerfile uses.
#
# One image holds every binary and each Railway service picks one with its start command:
#   migrate    /opengtm-migrate up     (owner DATABASE_URL, restart policy NEVER)
#   api        /api                    (runtime DATABASE_URL; serves the web UI too)
#   worker     /worker
#   scheduler  /opengtm-scheduler
ARG GO_VERSION=1.27.5

FROM oven/bun:1 AS web-build
WORKDIR /web
COPY apps/web/package.json apps/web/bun.lock ./
COPY apps/web/vendor/ ./vendor/
COPY apps/web/patches/ ./patches/
RUN bun install --frozen-lockfile --ignore-scripts
COPY apps/web/ .
RUN bun run build

FROM golang:${GO_VERSION} AS build
WORKDIR /src
COPY apps/backend-go/go.mod apps/backend-go/go.sum ./
RUN go mod download
COPY apps/backend-go/ .
RUN rm -rf internal/webui/dist
COPY --from=web-build /web/dist ./internal/webui/dist
ENV CGO_ENABLED=0 GOFLAGS=-trimpath
RUN go build -ldflags="-s -w" -tags webui -o /out/api ./cmd/api \
 && go build -ldflags="-s -w" -o /out/worker ./cmd/worker \
 && go build -ldflags="-s -w" -o /out/opengtm-scheduler ./cmd/scheduler \
 && go build -ldflags="-s -w" -o /out/opengtm-migrate ./cmd/migrate

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/ /
USER nonroot:nonroot
ENV API_ADDR=:8000
EXPOSE 8000
ENTRYPOINT ["/api"]
