# 奶蛙寻厕 · 多阶段镜像（React 构建产物 + Gin 单二进制）
# 构建：docker build -t naiwa .
# 运行：docker run -p 8080:8080 naiwa

FROM node:22-alpine AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend ./
RUN npm run build

FROM golang:1.23-alpine AS build
WORKDIR /src
ENV CGO_ENABLED=0
COPY go.mod go.sum ./
RUN go mod download
COPY cmd ./cmd
COPY internal ./internal
RUN go build -trimpath -ldflags "-s -w" -o /out/naiwa ./cmd/server

FROM alpine:3.20
RUN addgroup -S -g 10001 naiwa && adduser -S -D -u 10001 -G naiwa naiwa
WORKDIR /app
COPY --from=build /out/naiwa /app/naiwa
COPY --from=web /web/dist /app/frontend/dist
RUN mkdir -p /app/data && chown -R naiwa:naiwa /app
USER naiwa
ENV PORT=8080
ENV NAIWA_DATA=/app/data/naiwa.json
EXPOSE 8080
ENTRYPOINT ["/app/naiwa", "-web", "/app/frontend/dist", "-data", "/app/data/naiwa.json"]
