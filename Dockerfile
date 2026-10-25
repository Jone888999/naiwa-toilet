# 奶蛙寻厕 · 单容器镜像（Go 后端 + 静态前端）
# 适用于 Render / Railway / Fly.io / 任意 VPS 的 docker 部署。
# 构建：docker build -t naiwa .
# 运行：docker run -p 8080:8080 naiwa

FROM golang:1.23-alpine AS build
WORKDIR /src
ENV CGO_ENABLED=0
COPY go.mod ./
COPY cmd ./cmd
COPY internal ./internal
RUN go build -trimpath -ldflags "-s -w" -o /out/naiwa ./cmd/server

FROM alpine:3.20
RUN addgroup -S -g 10001 naiwa && adduser -S -D -u 10001 -G naiwa naiwa
WORKDIR /app
COPY --from=build /out/naiwa /app/naiwa
COPY web /app/web
COPY data /app/data
RUN chown -R naiwa:naiwa /app
USER naiwa
# 云平台会注入 PORT；本地 docker run 默认 8080。
ENV PORT=8080
EXPOSE 8080
ENTRYPOINT ["/app/naiwa"]
