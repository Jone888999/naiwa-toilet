# 奶蛙寻厕 v2 · 南昌大学前湖校区

> 一个认真找厕所、顺便养屎壳郎的校园 H5。
> **React 19 + Vite + TypeScript 前端 · Gin 分层后端 · 业务数据持久化到 JSON。**

![移动端核心页面](screenshots/overview.jpg)

| 个人中心 | 个人信息 | 假定位 |
| --- | --- | --- |
| ![个人中心](screenshots/profile.jpg) | ![个人信息](screenshots/personal-info.jpg) | ![假定位](screenshots/map-location.jpg) |

---

## 1. 这次重构做了什么

| 维度 | 旧版 | 新版 |
| --- | --- | --- |
| 前端 | `web/` 原生 JS，单文件 `app.js` 约 130 KB | `frontend/` React 19 + Vite + TypeScript，按功能拆分 |
| 路由 | 手写 tab 显隐 | React Router，`/today` `/circle` `/life` `/map` `/me` |
| 状态 | 全局 `state` + `renderAll()` | Zustand store：session / UI / modal / toast |
| 后端 | `net/http` + 手写 mux，逻辑写在 handler | Gin 1.10，transport → service → store 三层 |
| 数据 | `data/naiwa.json` | **不变**：同一份 JSON、同一套字段，旧数据直接可用 |
| localStorage | 主题 / 大字模式 | UI 偏好 + 登录态缓存 + 只读 profile 快照，业务数据仍以服务端为准 |
| 旧代码 | 仓库主体 | 移到 `legacy/`（`legacy/web`、`legacy/api`），只作参考 |

---

## 2. 运行

需要 **Go 1.23+**、**Node.js 20+**（只在构建前端时需要）。

### Windows 一键启动

双击 **`start.bat`**：

1. 如果 `frontend/dist` 不存在，自动 `npm install` + `npm run build`；
2. 启动 Gin 服务并打开 `http://127.0.0.1:8090`。

也可以先双击 `build.bat` 生成 `naiwa-server.exe`，再 `start.bat`。

### 命令行

```powershell
# 1) 构建前端（首次或改前端后）
cd frontend
npm install
npm run build
cd ..

# 2) 启动 Gin 服务（默认读取 frontend/dist 与 data/naiwa.json）
go run ./cmd/server
```

打开 `http://127.0.0.1:8090`。用 `0.0.0.0:8090` 启动时会在日志里打印手机可访问的局域网地址。

### 开发模式（Vite HMR）

```powershell
# 终端 A：Gin API（-dev 允许 Vite 代理来源）
go run ./cmd/server -addr 127.0.0.1:8090 -dev

# 终端 B：Vite
cd frontend
npm run dev        # http://localhost:5173，/api 自动代理到 8090
```

`dev.bat` 会一次打开两个窗口。

### 演示账号

```text
account:  shibajun
password: 123456
```

也可以点「游客通道」，或注册一个带生日的新账号（会获得对应生肖奶蛙）。

---

## 3. 目录结构

```text
厕所/
├─ cmd/server/main.go              # 启动、配置、静态目录解析、优雅退出
├─ internal/
│  ├─ config/                      # flag / 环境变量
│  ├─ transport/httpapi/           # Gin 路由、中间件、session、静态文件
│  ├─ service/                     # 业务规则：认证、资料、打卡、宠物、圈子
│  ├─ store/                       # JSON 仓库：原子写入 + .bak 备份
│  ├─ model/                       # 实体（User / Review / Post / Toilet / DB）
│  ├─ game/                        # 等级、任务、徽章、亲密度、宠物阶段
│  ├─ campus/                      # 前湖校区地标与示例厕所
│  └─ security/                    # PBKDF2、随机 token
├─ frontend/                       # React + Vite + TypeScript
│  ├─ src/app/                     # App、路由、AppShell、PhoneShell
│  ├─ src/features/                # auth / today / map / circle / life / profile / modals
│  ├─ src/shared/                  # api、stores、storage、ui、lib、data
│  ├─ public/css/                  # 原设计系统 CSS（原样复用）
│  ├─ public/assets/               # 奶蛙、生肖、壳壳、截图素材
│  └─ dist/                        # 构建产物（Go 服务直接托管）
├─ data/naiwa.json                 # 业务数据（运行时生成 / 保留）
├─ legacy/                         # 旧 web/ 与 net/http handler，仅参考
├─ docs/                           # API、架构、设计、测试、合并指南
├─ start.bat / build.bat / dev.bat
├─ Dockerfile / render.yaml
└─ screenshots/
```

---

## 4. 分层与数据流

```text
React 页面 / Zustand store
        │  fetch /api/*（same-origin cookie）
        ▼
Gin transport (internal/transport/httpapi)
        │  只做 JSON、cookie、状态码、参数绑定
        ▼
Service (internal/service)
        │  校验 + 业务规则 + 组装完整 Profile
        ▼
Store (internal/store)  ──JSON 原子写入──▶ data/naiwa.json (+ .bak)
```

约定：

1. **所有 mutation 返回完整 Profile**，前端 `applyAction()` 一次写入 store 与 localStorage 快照；
2. 头衔积分、坑位亲密度、便便币、任务、宠物成长全部由服务端计算，前端不伪造；
3. 前端只缓存“最近一次成功拉取的 profile”，断网时只读展示，并显示「离线」标记；
4. `Profile` 结构与旧版完全一致，`docs/API.md` 仍是接口契约。

### 主要接口（保持不变）

```text
POST /api/auth/register | /auth/login | /auth/guest | /auth/logout
GET  /api/session | /api/me | /api/toilets | /api/zodiacs
PATCH /api/me | /api/me/avatar
POST /api/checkins | /api/favorites | /api/reviews/{id}/like
POST /api/tasks/{id}/claim | /api/navigation | /api/share | /api/rewards/{id}/claim
POST /api/pet/care | /api/pet/shop
POST /api/posts | /api/posts/{id}/like
```

完整字段见 **[docs/API.md](docs/API.md)**；架构细节见 **[docs/架构说明.md](docs/架构说明.md)**。

---

## 5. 数据保存（重点）

- **主数据只存服务端**：`data/naiwa.json`。用户、头衔积分、坑位亲密度、便便币、评价、动态、收藏、任务、宠物状态全部落盘。
- 写入方式：序列化 → 临时文件 → `rename` 原子替换；同时把上一版复制为 `data/naiwa.json.bak`。
- 旧数据兼容：`model.DB` 字段没有改名，旧 `data/naiwa.json` 可直接被新服务读取。
- 重置演示数据：停止服务，备份后删除 `data/naiwa.json`，重新启动会重新生成种子数据。
- 手动备份：直接复制 `data/naiwa.json`（建议连同 `.bak`）。
- **localStorage 不存业务数据**，只存：

```text
naiwa:ui.theme       主题（butter / campus / camphor）
naiwa:ui.large       大字模式
naiwa:ui.location    手动选择的演示定位
naiwa:auth.lastAccount 上次登录 ID（仅用于填充输入框）
naiwa:cache.profile  最近一次成功的 Profile 只读快照（带版本号，可随时清除）
```

清空浏览器存储不会丢账号、积分、打卡记录；只是下次需要重新登录并重新拉取缓存。

---

## 6. 功能清单

- 登录 / 注册（生日→生肖）/ 游客通道 / 退出登录
- 首页：最近安全坑位、便意紧急度、六大校园服务、今日任务、实时情报、热榜、表情包、贴士
- 地图：搜索、筛选（有纸 / 无障碍 / 24h / 坑位多 / 母婴室 / 夜间开放）、点位、收藏、模拟导航
- 打卡：选择坑位、1–5 💩 评分、标签、评价、头衔分、坑位亲密度、便便币、升级弹窗
- 生活：壳壳养成、投喂 / 陪玩 / 清洁、小卖部、坑位亲密度、成长图鉴、生肖图鉴、形象图鉴、补给站
- 圈子：动态列表、点赞、评论预览、发布、话题
- 我的：个人信息、历史、收藏、关注排行、我的奶蛙、头衔路线、勋章墙、形象、足迹
- 设置：主题（奶蛙黄 / 前湖蓝 / 香樟绿）、大字模式、关于、接口状态、退出登录
- localStorage 缓存与离线只读提示

---

## 7. 验证

```powershell
# 后端
go test ./...

# 前端
cd frontend
npm run typecheck
npm run build
```

已验证：

- `go test ./...` 通过（登录 / Session / 打卡 / 亲密度 / 便便币 / 小卖部 / 任务 / 升级 / 头像 / 评价点赞 / 发布 / 注册生肖 / 游客 / 参数校验）；
- `npm run build` 通过（TypeScript strict + Vite 产物）；
- 浏览器实测 430×932：登录 → 首页 → 地图 → 导航 → 打卡 → 升级弹窗 → 生活页投喂 → 个人中心 → 设置/主题切换，控制台 0 错误，无横向滚动。

---

## 8. 部署

### Docker

```bash
docker build -t naiwa .
docker run -p 8080:8080 -v naiwa-data:/app/data naiwa
```

镜像分两阶段：Node 构建前端 → Go 编译单二进制；运行镜像只包含二进制、`frontend/dist` 与 `data/`。

> 挂载 `/app/data`，否则容器重建会丢掉 `naiwa.json`。

### Render

`render.yaml` 已配置 Docker 运行时与 `/api/health` 健康检查，直接 Blueprint 部署即可（记得给 `/app/data` 配持久磁盘，免费实例没有持久盘）。

---

## 9. 旧代码

`legacy/` 保留了重构前的 `web/`（原生 JS 前端）与 `internal/api/`（net/http handler），只用于对照行为与样式，不参与构建。确认新版稳定后可以整体删除。

---

## 10. 边界与声明

- 课程 / 比赛演示项目，不是学校官方应用。
- 厕所点位、距离、开放时间、无障碍情况为示例数据，真实信息以现场和南大家园为准。
- 地图是手绘示意图，不请求定位权限，不调用第三方地图 SDK。
- 登录、内容审核、找回密码、求纸实时推送等生产级能力未接入。
- 参考素材仅用于非商业课程项目；平台水印已在切图阶段处理。

## 11. 参考

- [南昌大学国际教育学院 · 多彩校园](https://iec.ncu.edu.cn/xysh/dcxy.htm)
- [南昌大学 · 光影南大](https://www.ncu.edu.cn/info/1050/14021.htm)
- [南昌大学学生工作处 / 南大家园](https://xgc.ncu.edu.cn/)
- [南大家园 App Store 页面](https://apps.apple.com/mo/app/%E5%8D%97%E5%A4%A7%E5%AE%B6%E5%9B%AD/id1209726561)
