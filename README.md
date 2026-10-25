# 奶蛙寻厕 v2 · 南昌大学前湖校区

> 一个认真找厕所、顺便养屎壳郎的校园 H5。  
> **Go 后端 + 原生移动端前端**，无第三方 Go 依赖，打开即跑。

![移动端核心页面](screenshots/overview.jpg)

| 个人中心 | 个人信息 | 假定位 |
| --- | --- | --- |
| ![个人中心](screenshots/profile.jpg) | ![个人信息](screenshots/personal-info.jpg) | ![假定位](screenshots/map-location.jpg) |

> 截图已压缩为 430px 宽 JPEG；仓库里不保留 8MB 的原始 PNG。

---

## 1. 运行

需要 **Go 1.23+**（本项目使用 `net/http` 标准库与 1.22+ 的 method route）。

### Windows 一键启动

双击 **`start.bat`**，会自动打开浏览器：

```text
http://127.0.0.1:8090
```

如果本地已经用 `build.bat` 构建了 `naiwa-server.exe`，start.bat 会优先运行 exe；否则直接 `go run ./cmd/server`。  
**GitHub 仓库不提交 exe 等构建产物**，`build.bat` 可在本地重新生成。

### 命令行启动

```powershell
cd <项目目录>
go run ./cmd/server -addr 0.0.0.0:8090
```

`0.0.0.0` 便于手机访问。启动日志会打印本机与局域网地址，例如：

```text
本机访问: http://127.0.0.1:8090
手机访问: http://10.102.172.152:8090
```

手机和电脑连同一个 Wi-Fi，用局域网地址打开即可。

### 演示账号

```text
account:  shibajun
password: 123456
```

也可以点「游客通道」，或注册一个带生日的新账号（会获得对应生肖奶蛙）。

### 数据

- 默认数据：`data/naiwa.json`，首次启动自动生成演示数据。
- 重置演示数据：停止服务，删除 `data/naiwa.json`，重新启动。
- 用户密码使用 PBKDF2-HMAC-SHA256 + 随机盐；不存明文。
- Session 存在内存中，服务重启后需要重新登录；业务数据仍在。

---

## 2. 这次升级做了什么

### 2.1 后端全部改成 Go

```text
cmd/server/main.go          HTTP 启动、静态文件、优雅退出
internal/api/               路由、鉴权、session、handler、中间件
internal/campus/            前湖校区地标与示例厕所设施
internal/game/              等级、任务、徽章、生肖、宠物阶段与动作
internal/model/             User / Review / Post / Toilet / DB
internal/security/          PBKDF2、随机 token
internal/store/             JSON 持久化、种子数据、并发锁
web/                        前端（HTML / CSS / JS）
data/naiwa.json             运行时生成
```

- 不再用 localStorage 保存用户数据。
- 登录、头衔积分、坑位亲密度、打卡、打分、评价、任务、头像、宠物、圈子、厕所目录全部走 API。
- 前端只保留 UI 偏好（大字模式）在 localStorage。

### 2.2 用户信息、头衔积分与坑位亲密度

- 注册：昵称、唯一登录 ID、密码、生日、学院。
- 登录 / 游客通道 / 退出登录。
- 个人资料编辑：昵称、生日、学院、签名。
- 生日自动匹配十二生肖奶蛙。
- **头衔积分** 7 级头衔：Lv.1 初来乍到 → Lv.7 奶蛙守护者。
- **坑位亲密度** 单独算：对同一个厕所打卡，从「点头之交」到「本命坑」。
- 等级 / 任务 / 奖励 / 头衔积分 / 坑位亲密度 / 便便币全部由服务端校验，不在前端伪造。
- 个人主页新增「坑位亲密度」前三名卡片；地图详情、首页最近坑位也会显示你与这个坑的关系。
- 个人中心补齐原型中的入口：**个人信息、历史记录、我的收藏、关注排行、我的奶蛙**。
- 头像 / 铅笔进入「个人信息」页，包含头像、昵称、头衔、个人简介四项，和低保真原型一致。
- 收藏坑位会持久化到 Go 服务；历史记录复用真实打卡评价；关注排行和「我的奶蛙」使用演示数据。

### 2.3 十二生肖奶蛙

- 从你提供的 AI 生肖奶蛙拼图中，逐格抠图、去水印、加柔和阴影，输出 12 个透明 WebP。
- 注册填写生日即可即时预览并领取本命生肖奶蛙。
- 生日按中国农历春节分界计算（1980–2035 春节表）。
  - 例：`2005-02-08 → 猴`，`2005-02-09 → 鸡`。
- 生肖会出现在：登录/注册预览、欢迎弹窗、首页生肖卡、个人主页生肖卡、生活页十二生肖图鉴、编辑资料预览。

### 2.4 坑位亲密度 → 便便币 → 壳壳

**不是“每天免费照顾 5 次”**，而是先对某个厕所坚持打卡，再拿资源养壳壳：

```text
同一个厕所每日首次打卡
  → 坑位亲密度 +（10 + 连续天数 × 2，单次 ≤20）
  → 便便币 +1–3
  → 去壳壳小卖部兑换奶屎球 / 逗虫棒 / 泡泡刷
  → 消耗物品照顾壳壳
```

- 5 个原创 SVG 阶段：蛋期、幼虫期、蛹期、成虫期、王期。
- 每个阶段都有独立造型、皇冠、红围巾、奶屎球和眼睛高光。
- 每日首次打卡同一坑位才结算；同一天重复打卡只新增评价和 +10 头衔分，不重复发便便币。
- 连续 ≥3 天、坑位亲密度到 Lv.3 都会提高单次便便币收益。
- 生活页有完整养成卡、状态条、库存、小卖部、成长图鉴；个人主页和首页有迷你入口。
- 后端持久化；没有物品时服务端直接拒绝照顾，不能白嫖。

### 2.5 前湖校区主页

主页重做为「前湖校区 · 北院」的移动端首页，新增：

- 最近安全坑位：距离、步行时间、坑位数、纸量、无障碍、开放时间、最新情报。
- **便意紧急度滑杆**：从“岁月静好”到“十万火急”，实时改变建议。
- **本命生肖奶蛙卡**：生日 + 生肖 + 性格。
- **壳壳迷你养成卡**。
- **南大家园服务入口**：课表、场馆预约、校园卡、校医院、失物招领、设施报修（接口占位，不假装打通）。
- **厕友实时情报**：补纸、排队、夜间开放等。
- **校园厕所热榜**。
- **AI 奶蛙表情包横滑**：新增雨伞、窗边、车里、侧眼、木筏等原图素材。
- **无障碍 / 24h / 母婴室 / 夜间开放**地图筛选。
- **当前定位：xxx**：地图页和首页显示假定位，可在三个校园位置之间手动切换，不调用系统 GPS。
- 导航为「模拟路线」，不读取真实位置、不请求定位权限。
- **大字模式**（设置里切换）。
- **三套主题**：奶蛙黄 / 前湖蓝 / 香樟绿，设置里切换并记忆到 `localStorage`。

### 2.6 交互细节

- 页面文字默认不可框选、复制、拖拽，长按图片也不弹出系统菜单，更接近原生 App。
- 表单输入框和 textarea 仍可选择/编辑，保证正常输入。
- 需要可复制的内容可以显式加 `.selectable`，未来给邀请码、地址等留了口子。
- 顶栏、底栏、弹窗按钮、地图 pin 都不会出现“选到一半的文字高亮”。

### 2.7 给另外两位同学留的接入位

前端已预埋三个插槽：

```text
home-extra     首页「校园服务」下方
profile-extra  个人主页数据卡下方
map-extra      地图详情 / 附近列表下方
```

`web/js/modules/team-slots.js` 里放了一个虚拟「坑友周榜」示例，演示如何：

- 读取当前 profile；
- 用 `data-action` 复用主程序的地图跳转；
- 挂载一个队友自己的卡片；
- 替换成真实排行榜接口。

`web/js/modules/README.md` 有完整接入说明。Go 侧仍然只有一个 `api.Server` / 一个 `model.Toilet`，队友可以直接加 handler 和字段。

### 2.8 设施数据（队友 A 的合并点）

`internal/model/model.go` 里的 `Toilet` 已包含：

```text
id / name / landmark / area / building / floor
distance / rating / reviewCount / stalls
hasPaper / accessible / open24h / babyRoom
openHours / tags / notes / image
x / y（百分比示意坐标）
report / updatedAt
```

地图、主页最近坑位、打卡选择、排行榜全部读取同一份 `toilets`，队友只需替换数据源或扩展字段，不需要改用户系统。

### 2.9 评分与求助（队友 B 的合并点）

- 打卡 `POST /api/checkins` 同时完成：打卡、1–5 💩 评分、标签、评价、头衔积分、坑位亲密度、便便币、任务、连续天数。宠物成长只由消耗物品的照顾动作产生。
- 评价点赞 `POST /api/reviews/{id}/like`。
- 任务领取 `POST /api/tasks/{id}/claim`，服务端校验进度。
- 求纸广播前端为演示交互；建议新增 `HelpRequest` 模型而不是复用 Review，详见合并指南。

---

## 3. 目录

```text
厕所/
├─ go.mod
├─ start.bat                    # 一键启动
├─ build.bat                    # 构建 naiwa-server.exe
├─ cmd/server/main.go
├─ internal/
│  ├─ api/
│  ├─ campus/
│  ├─ game/
│  ├─ model/
│  ├─ security/
│  └─ store/
├─ web/
│  ├─ index.html
│  ├─ css/styles.css            # v1 设计系统
│  ├─ css/v2.css                # 生肖/宠物/新主页/离线页/禁选中
│  ├─ css/themes.css            # 奶蛙黄 / 前湖蓝 / 香樟绿
│  ├─ js/data.js                # 静态视觉与文案
│  ├─ js/api.js                 # API client
│  ├─ js/app.js                 # 页面、状态、交互
│  ├─ js/modules/               # 队友页面接入位与示例
│  └─ assets/
│     ├─ images/                # 奶蛙、奶屎、场景图
│     ├─ zodiac/                # 12 个生肖奶蛙透明图
│     ├─ pet/                   # 5 个壳壳阶段 SVG
│     └─ gifs/                  # 透明动态奶蛙
├─ data/                        # 运行时 JSON（不提交真实用户数据）
├─ docs/
│  ├─ API.md
│  ├─ 合并指南.md
│  ├─ 校园数据说明.md
│  ├─ 设计说明.md
│  └─ 测试记录.md
└─ screenshots/                 # 压缩后的 README 预览图
```

> 为了控制 GitHub 仓库体积，`assets/source-reference/`、原始高清 PNG 截图和 `naiwa-server.exe` 不进入仓库；完整本地演示版单独保留。原始参考图不随仓库上传，页面只加载裁剪压缩后的 `web/assets/` 资源，素材仅用于非商业课程项目。

---

## 4. 接口

完整字段、请求示例、错误约定见 **[docs/API.md](docs/API.md)**。

快速健康检查：

```bash
curl http://127.0.0.1:8090/api/health
```

关键接口：

```text
POST /api/auth/register
POST /api/auth/login
POST /api/auth/guest
GET  /api/me
PATCH /api/me
PATCH /api/me/avatar
POST /api/checkins
POST /api/favorites
POST /api/reviews/{id}/like
POST /api/tasks/{id}/claim
POST /api/navigation
POST /api/share
POST /api/rewards/{id}/claim
POST /api/pet/care
POST /api/pet/shop
PATCH /api/pet
POST /api/posts
POST /api/posts/{id}/like
GET  /api/toilets
GET  /api/zodiacs
```

---

## 5. 三个人怎么合并

见 **[docs/合并指南.md](docs/合并指南.md)**。

核心约定：

1. 一个 Go module、一个前端入口、一个 `state.profile`。
2. 设施统一用 `model.Toilet`；评分统一走 `POST /api/checkins`。
3. 求助、评论、图片导航各自建独立模型，不要复用 Review。
4. 所有 mutation 返回完整 profile，前端统一 `renderAll()`。
5. 用户数据只存 Go 服务；localStorage 只放 UI 偏好。

---

## 6. 验证

- `go test ./...`：通过。
- Chrome headless 430 × 932：无横向滚动，控制台 0 错误。
- 320 × 700 小屏：无横向滚动。
- 本项目定位为手机 H5，不单独做电脑端布局；桌面只作为顺手预览。
- 已跑通：
  - 注册 → 生肖欢迎弹窗 → Lv.1 主页 → 编辑生日 → 生肖切换；
  - 登录 → 地图筛选 → 选点 → 导航 → 打卡 → +50 → Lv.5 升级弹窗；
  - 坑位打卡 → 坑位亲密度 / 便便币结算 → 小卖部兑换 → 投喂扣库存 → 缺货弹小卖部；
  - 同一天重复打卡同一坑位不重复发便便币；
  - 个人中心 → 个人信息 4 行 → 历史记录 / 收藏 / 关注排行 / 我的奶蛙；
  - 地图「当前定位」假数据切换，不调用 GPS；
  - 发动态 → 圈子刷新；
  - 主题切换 / 大字模式 / 文字不可框选；
  - 设置 → 退出 → 游客登录。
- 后端 API 自动化测试覆盖：
  - 登录 / Session / 评价统计；
  - 打卡 + 任务 + 升级 + 头像 + 评价点赞；
  - 坑位亲密度 + 便便币 + 小卖部 + 物品消耗；
  - 同日重复打卡不重复结算；
  - 注册生肖 / 退出登录；
  - 游客与非法参数。

详见 [docs/测试记录.md](docs/测试记录.md)。

---

## 7. 边界与声明

- 这是课程/比赛演示项目，不是学校官方应用。
- 厕所点位、距离、开放时间、无障碍情况为**示例数据**，真实信息请以现场和南大家园为准。
- 南大家园的课表、成绩、场馆预约、校园卡等入口目前只做了 UI 占位，真实接入需要学校授权与接口。
- 地图是手绘示意图，不请求定位权限，不调用第三方地图 SDK。
- 登录、内容审核、找回密码、求纸实时推送等生产级能力未接入；正式上线前需补。
- 参考图中的平台水印已在切图阶段处理，原始素材仅作学习与课程项目使用。

## 8. 参考

- [南昌大学国际教育学院 · 多彩校园](https://iec.ncu.edu.cn/xysh/dcxy.htm)
- [南昌大学 · 光影南大](https://www.ncu.edu.cn/info/1050/14021.htm)
- [南昌大学学生工作处 / 南大家园](https://xgc.ncu.edu.cn/)
- [南大家园 App Store 页面](https://apps.apple.com/mo/app/%E5%8D%97%E5%A4%A7%E5%AE%B6%E5%9B%AD/id1209726561)

> 设计说明与更细的界面决策见 [docs/设计说明.md](docs/设计说明.md)。

---

## 9. 上传 GitHub

这个文件夹已经按 GitHub 上传整理过：

- 约 **2.5MB**，低于 GitHub 网页上传的常见限制。
- 不包含 `naiwa-server.exe`（可用 `build.bat` 重新构建）。
- 不包含 8MB 原始高清截图，只保留压缩后的 7 张 README 预览图。
- 不包含 `assets/source-reference/` 原始参考大图。
- `data/naiwa.json`、`.exe`、`.zip`、浏览器测试目录都已在 `.gitignore` 中。

### 方式 A：网页上传

1. 在 GitHub 新建仓库。
2. 打开仓库 → **Add file → Upload files**。
3. 把 `D:\桌面\厕所` 里的文件/文件夹拖进去。
4. 确认没有把 `naiwa-server.exe`、`data/naiwa.json` 拖进去。
5. Commit changes。

### 方式 B：Git 命令

```powershell
cd "D:\桌面\厕所"
git init
git add .
git commit -m "feat: naiwa campus toilet H5"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

推送前可以检查：

```powershell
git status
git ls-files
```

> 注意：这是 **Go 后端 + H5 前端**，不能直接用 GitHub Pages 运行后端。GitHub 只用来托管源码；要在线运行，需要把 Go 服务部署到 Render / Railway / 自有服务器，或者本地 `go run`。

