# 奶蛙寻厕 · 南昌大学前湖校区

> 一个认真找厕所、顺便养一只屎壳郎的校园 H5。
> **React 19 + Vite + TypeScript 前端 · Gin 后端 · 业务数据持久化到 JSON。**

> 完整代码、文档与脚本位于 [`dev`](https://github.com/Jone888999/naiwa-toilet/tree/dev) 分支；
> 本页用于介绍项目定位、功能与架构。

![移动端核心页面](https://raw.githubusercontent.com/Jone888999/naiwa-toilet/dev/screenshots/overview.jpg)

| 个人中心 | 个人信息 | 演示定位 |
| --- | --- | --- |
| ![个人中心](https://raw.githubusercontent.com/Jone888999/naiwa-toilet/dev/screenshots/profile.jpg) | ![个人信息](https://raw.githubusercontent.com/Jone888999/naiwa-toilet/dev/screenshots/personal-info.jpg) | ![演示定位](https://raw.githubusercontent.com/Jone888999/naiwa-toilet/dev/screenshots/map-location.jpg) |

---

## 1. 项目定位

奶蛙寻厕面向南昌大学前湖校区的校园场景，把「找厕所」做成一套有养成感的移动端 H5：

- 地图与设施目录告诉你最近的坑位、纸量、无障碍与开放时间；
- 打卡、评价、任务和头衔积分构成轻量成长线；
- 对同一个厕所持续打卡会积累「坑位亲密度」，产出便便币；
- 便便币用于养成一只叫「壳壳」的屎壳郎；
- 圈子承载厕所文学、求助和校园情报。

项目是课程 / 比赛演示，不接入学校真实系统，不请求 GPS，厕所数据为示例采集。

---

## 2. 功能地图

| 模块 | 能力 |
| --- | --- |
| 认证 | 注册（生日匹配生肖）、登录、游客通道、退出登录 |
| 今日 | 最近安全坑位、便意紧急度、校园服务入口、今日任务、实时情报、热榜、表情包 |
| 地图 | 搜索、筛选（有纸 / 无障碍 / 24h / 坑位多 / 母婴室 / 夜间开放）、点位详情、收藏、模拟导航 |
| 打卡 | 选坑位、1–5 💩 评分、标签、评价、头衔分、坑位亲密度、便便币、升级弹窗 |
| 生活 | 壳壳养成、投喂 / 陪玩 / 清洁、小卖部、成长图鉴、生肖图鉴、形象图鉴、头衔补给 |
| 圈子 | 动态列表、点赞、评论预览、发布、话题标签 |
| 我的 | 个人信息、历史记录、收藏、关注排行、我的奶蛙、头衔路线、勋章墙、足迹 |
| 设置 | 三套主题、大字模式、关于、接口状态、退出登录 |

---

## 3. 技术栈

| 层 | 选型 | 用途 |
| --- | --- | --- |
| 前端框架 | React 19 + TypeScript | 页面、组件与状态 |
| 构建 | Vite 6 | 开发服务器、HMR、生产构建 |
| 路由 | React Router 7 | `/today` `/circle` `/life` `/map` `/me` |
| 客户端状态 | Zustand | session / UI / modal / toast |
| 后端 | Go 1.23+ + Gin 1.10 | API、Cookie Session、静态托管 |
| 存储 | JSON 文件 | `data/naiwa.json`，原子写入 + `.bak` |
| 密码 | PBKDF2-HMAC-SHA256 | 随机盐 + 12 万次迭代 |
| 样式 | 原生 CSS 设计系统 | 手机壳、卡片、主题变量 |

---

## 4. 架构总览

```text
┌────────────────────────── 浏览器 ──────────────────────────┐
│  React SPA（Vite 构建）                                    │
│  React Router · Zustand · fetch                            │
│  localStorage：主题 / 大字 / 定位 / 登录 ID / Profile 快照 │
└───────────────┬───────────────────────────┬────────────────┘
                │ GET / 静态资源             │ /api/* JSON
                ▼                           ▼
┌────────────────────────── Gin 服务 ────────────────────────┐
│ transport/httpapi  路由 · 中间件 · Session · SPA fallback   │
│        │                                                    │
│        ▼                                                    │
│ service            校验 · 业务规则 · Profile 聚合           │
│        │                                                    │
│        ▼                                                    │
│ store              RWMutex · 原子写 · .bak                  │
│        │                                                    │
│        ▼                                                    │
│ data/naiwa.json    用户 / 评价 / 动态（唯一真相源）         │
│                                                             │
│ 支撑包：model 实体 · game 数值规则 · campus 校园数据        │
│         security PBKDF2 / token                             │
└─────────────────────────────────────────────────────────────┘
```

一个进程同时提供 API 和前端静态文件，部署只需要一个二进制和一个数据卷。

---

## 5. 后端设计

### 5.1 分层

| 层 | 目录 | 职责 |
| --- | --- | --- |
| 传输层 | `internal/transport/httpapi` | 路由、中间件、Cookie、JSON 绑定、状态码、静态托管 |
| 服务层 | `internal/service` | 输入校验、业务规则、事务内聚合 Profile、领域错误 |
| 存储层 | `internal/store` | 文件读写、并发锁、种子数据、备份 |
| 领域支撑 | `model` `game` `campus` `security` | 实体、等级公式、校园数据、密码学 |

依赖方向固定为 `transport → service → store → model`。传输层不认识文件，存储层不认识等级和任务。

### 5.2 请求链路

```text
Recovery → 访问日志 → 安全响应头 → 同源校验 → 路由
  → requireAuth（解析 Cookie Session）
  → bindJSON（1 MiB 上限、拒绝未知字段、只允许一个 JSON 对象）
  → handler → service → store.Update
  → JSON 响应
```

- 公开接口：`/api/health`、`/api/session`、`/api/auth/*`、`/api/toilets`、`/api/zodiacs`
- 鉴权接口：`/api/me`、打卡、收藏、评价点赞、任务、导航、分享、奖励、宠物、动态

### 5.3 数据一致性

- 单进程内 `sync.RWMutex`：读用 `View`，写用 `Update`。
- 写入顺序：改内存 → 序列化 → 写 `.tmp` → `os.Rename` 原子替换。
- 替换前保留上一版为 `data/naiwa.json.bak`。
- 启动时 JSON 损坏会重命名为 `.broken-<时间>` 并重新播种。
- `normalize()` 为缺失字段补默认值，数据文件可以直接手工检查。

### 5.4 错误与安全

- 领域错误用 `service.Error{Kind, Message}` 表达，传输层统一映射：
  `invalid → 400`、`unauthorized → 401`、`forbidden → 403`、`notFound → 404`、`conflict → 409`、`internal → 500`。
- 密码只存 PBKDF2 哈希与随机盐。
- Session 为 HttpOnly + SameSite=Lax Cookie，有效期 7 天。
- 修改类请求校验 `Origin`；响应带 CSP、`X-Frame-Options`、`nosniff`。
- 静态文件做路径穿越校验；缺失资源返回 404，不回落成 HTML。

---

## 6. 前端设计

### 6.1 启动流程

```text
读取 localStorage 的 Profile 快照 → 先渲染（stale）
  → GET /api/session
      ├─ 已登录：覆盖为服务端最新 Profile
      ├─ 未登录：清缓存 → 登录页
      └─ 连不上：保留快照，标记离线
```

主题、大字模式和全局弹窗 / Toast 在根组件挂载，页面切换只替换中间的 tab 内容。

### 6.2 分层

```text
src/
├─ app/          启动、路由、AppShell、PhoneShell
├─ features/     auth / today / map / circle / life / profile / modals
├─ shared/
│  ├─ api/       fetch 封装 + 与 Go JSON 对齐的类型
│  ├─ stores/    session / ui / modal / toast
│  ├─ storage/   带版本号的 localStorage
│  ├─ lib/       格式化、生肖、异步按钮、错误处理
│  ├─ data/      静态视觉与文案
│  └─ ui/        Icon / Sprite / Sheet / 评分等原语
└─ public/       CSS 设计系统与素材
```

页面只负责组合，跨页卡片（生肖、壳壳、亲密度、评价、任务、形象、勋章）放在 `features/shared`。

### 6.3 状态划分

| Store | 内容 | 是否持久化 |
| --- | --- | --- |
| `session` | 登录态、Profile、stale / offline | Profile 快照写入 localStorage |
| `ui` | 主题、大字、定位、地图筛选 / 搜索、评价筛选 | 主题 / 大字 / 定位写入 localStorage |
| `modal` | 当前弹窗 `kind + props` | 否 |
| `toast` | 当前提示 | 否 |

服务端状态与 UI 状态严格分开：Profile 只由服务端提供，浏览器只记偏好。

### 6.4 一次写操作

```text
CheckinModal
  → POST /api/checkins
  → service.Checkin：校验 + 写锁内更新 + 组装 Profile
  → 返回 Action{profile, levelUp?, gained, message}
  → applyAction()：更新 Zustand + 快照、关闭弹窗、升级弹窗、Toast
```

所有写接口都返回完整 Profile，因此首页、地图、个人中心共享同一份状态，不会各自过期。

### 6.5 弹窗与视觉

- 弹窗用可辨识联合 `kind + props` 管理，`ModalHost` 统一渲染 31 种弹窗。
- `Sheet` 统一处理背景点击、Esc、滚动锁。
- 手机壳、状态栏、tabbar、卡片和主题全部来自 `public/css`，React 只负责结构与交互。
- 图标使用内联 SVG sprite，避免额外图标依赖。

---

## 7. 数据存储

### 7.1 服务端

`data/naiwa.json` 是唯一业务真相源，包含：

```text
User          账号、密码哈希、头衔积分、任务、收藏、宠物、坑位亲密度
ToiletBond    对某个厕所的亲密度、打卡次数、连续天数
Review        评分、标签、评价、点赞
Post          圈子动态、点赞、评论数
DB            users / accounts / reviews / posts
```

写入是「临时文件 + rename」的原子替换，并保留 `.bak`，单文件即可备份和恢复。

### 7.2 浏览器

localStorage 只保存偏好与只读快照：

| Key | 内容 |
| --- | --- |
| `naiwa:ui.theme` | 主题 |
| `naiwa:ui.large` | 大字模式 |
| `naiwa:ui.location` | 演示定位 |
| `naiwa:auth.lastAccount` | 上次登录 ID |
| `naiwa:cache.profile` | 最近一次 Profile 快照（带版本号） |

退出登录或收到 401 时会删除快照；清空浏览器存储不会影响账号、积分和打卡记录。

---

## 8. 目录结构

```text
naiwa-toilet/
├─ cmd/server/main.go          # 启动、配置、静态目录、优雅退出
├─ internal/
│  ├─ transport/httpapi/       # Gin 路由、中间件、Session、静态托管
│  ├─ service/                 # 认证、资料、打卡、宠物、圈子
│  ├─ store/                   # JSON 仓库
│  ├─ model/                   # 实体
│  ├─ game/                    # 等级、任务、徽章、亲密度、宠物阶段
│  ├─ campus/                  # 校园地标与示例厕所
│  └─ security/                # PBKDF2、随机 token
├─ frontend/
│  ├─ src/                     # React 应用
│  ├─ public/                  # CSS 与素材
│  └─ dist/                    # 构建产物（由 Go 托管）
├─ data/naiwa.json             # 业务数据
├─ docs/                       # API、架构、设计、测试
├─ start.bat / build.bat / dev.bat
├─ Dockerfile / render.yaml
└─ screenshots/
```

---

## 9. 接口一览

```text
POST /api/auth/register | /auth/login | /auth/guest | /auth/logout
GET  /api/session | /api/me | /api/toilets | /api/zodiacs
PATCH /api/me | /api/me/avatar
POST /api/checkins | /api/favorites | /api/reviews/{id}/like
POST /api/tasks/{id}/claim | /api/navigation | /api/share | /api/rewards/{id}/claim
POST /api/pet/care | /api/pet/shop
POST /api/posts | /api/posts/{id}/like
```

统一约定：错误返回 `{ "error": "可直接展示的中文原因" }`；需要登录的接口依赖 HttpOnly Cookie。
完整字段见 [`docs/API.md`](https://github.com/Jone888999/naiwa-toilet/blob/dev/docs/API.md)。

---

## 10. 本地运行

```powershell
git clone -b dev https://github.com/Jone888999/naiwa-toilet.git
cd naiwa-toilet
```

Windows 双击 `start.bat`：缺少 `frontend/dist` 时会自动安装依赖并构建，然后启动服务并打开
`http://127.0.0.1:8090`。

手动运行：

```powershell
cd frontend
npm install
npm run build
cd ..

go run ./cmd/server
```

开发模式（Vite HMR）：

```powershell
go run ./cmd/server -addr 127.0.0.1:8090 -dev

cd frontend
npm run dev      # http://localhost:5173，/api 代理到 8090
```

也可以直接用 `dev.bat` 一次打开两个窗口。

体验账号：

```text
account:  shibajun
password: 123456
```

---

## 11. 部署

```bash
docker build -t naiwa .
docker run -d -p 8080:8080 -v naiwa-data:/app/data naiwa
```

镜像分两阶段：Node 构建前端 → Go 编译单二进制；运行镜像只包含二进制、前端产物和数据目录。

- 生产环境务必把 `/app/data` 挂成持久卷，否则容器重建会丢失 `naiwa.json`；
- 云平台注入 `PORT` 时服务会自动监听该端口；
- 数据文件路径可用 `-data` 或 `NAIWA_DATA` 覆盖。

---

## 12. 边界与演进

- 厕所点位、距离、开放时间、无障碍信息为示例数据，真实信息以现场和南大家园为准；
- 地图是手绘示意图，不请求定位权限，不调用第三方地图 SDK；
- 登录、内容审核、找回密码、求纸实时推送等生产级能力未接入；
- 数据层当前是单文件 JSON：适合演示和单实例；数据量增长后可替换为 SQLite / Postgres，
  接口层与前端无需改动；
- Session 存在内存中，多实例部署时可换成 Redis 或签名 Token。

---

## 13. 更多文档

- [架构说明](https://github.com/Jone888999/naiwa-toilet/blob/dev/docs/架构说明.md)
- [API 契约](https://github.com/Jone888999/naiwa-toilet/blob/dev/docs/API.md)
- [设计说明](https://github.com/Jone888999/naiwa-toilet/blob/dev/docs/设计说明.md)
- [测试记录](https://github.com/Jone888999/naiwa-toilet/blob/dev/docs/测试记录.md)
- [合并指南](https://github.com/Jone888999/naiwa-toilet/blob/dev/docs/合并指南.md)

> 本产品不含真实厕所，但包含真实便意。 —— NAIWA LAB
