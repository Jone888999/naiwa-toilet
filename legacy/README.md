# legacy · 重构前代码（仅参考）

这里保留 2026-12 重构前的代码，方便对照旧行为与样式；**不参与构建、不参与测试**。

```text
legacy/
├─ web/     原生 HTML / CSS / JS 前端（index.html、css/、js/、assets/）
└─ api/     旧 net/http handler（server / auth / profile / community / sessions / types）
```

## 为什么不会被编译

`legacy/api/*.go` 的每个文件都以：

```go
//go:build legacy
```

开头，默认构建会忽略整包。需要临时查看旧实现时：

```powershell
go test -tags legacy ./legacy/api
```

## 恢复旧版前端

Go 服务仍支持 `-web` 参数：

```powershell
go run ./cmd/server -web legacy/web
```

但旧前端只调用 `/api/*`，接口契约与新版一致，因此可以和 Gin 后端兼容；
新版前端在 `frontend/`，生产构建产物在 `frontend/dist`。

## 新代码在哪

| 旧位置 | 新位置 |
| --- | --- |
| `legacy/web/css/*` | `frontend/public/css/*`（原样复用） |
| `legacy/web/assets/*` | `frontend/public/assets/*` |
| `legacy/web/js/data.js` | `frontend/src/shared/data/catalog.ts` |
| `legacy/web/js/app.js` | `frontend/src/features/*` + `shared/stores/*` |
| `legacy/api/*.go` | `internal/transport/httpapi/*` + `internal/service/*` |
