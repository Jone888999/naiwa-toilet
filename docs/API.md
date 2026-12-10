# 奶蛙寻厕 · Go API v2

> **2026-12 重构**：接口契约保持不变；服务端改为 Gin（`internal/transport/httpapi`），
> 业务规则集中在 `internal/service`，数据仍持久化到 `data/naiwa.json`（原子写入 + `.bak`）。
> 前端 localStorage 只存 UI 偏好与只读 Profile 快照，详见 [架构说明.md](架构说明.md)。

Base：`http://127.0.0.1:8090/api`

所有请求 / 响应均为 JSON。需要登录的接口依赖 HttpOnly Cookie：

```text
naiwa_session=<random token>
Path=/
SameSite=Lax
HttpOnly
有效期 7 天
```

错误统一为：

```json
{ "error": "可直接展示给用户的中文原因" }
```

演示账号：

```text
account: shibajun
password: 123456
```

---

## 1. Endpoint 总表

| 方法 | 路径 | 登录 | 作用 |
| --- | --- | --- | --- |
| GET | `/health` | 否 | 健康检查 |
| GET | `/session` | 否 | 恢复登录态；已登录返回 profile |
| POST | `/auth/register` | 否 | 注册并建立会话 |
| POST | `/auth/login` | 否 | 登录 |
| POST | `/auth/guest` | 否 | 创建游客账号 |
| POST | `/auth/logout` | 是/否 | 清除 session |
| GET | `/me` | 是 | 获取完整个人主页数据 |
| PATCH | `/me` | 是 | 修改昵称、签名、生日、学院 |
| PATCH | `/me/avatar` | 是 | 切换已解锁头像 |
| POST | `/checkins` | 是 | 打卡 + 打分 + 评价 + 坑位亲密度 + 便便币 |
| POST | `/favorites` | 是 | 收藏/取消收藏一个厕所 |
| POST | `/reviews/{id}/like` | 是 | 点赞/取消点赞评价 |
| POST | `/tasks/{id}/claim` | 是 | 领取任务奖励 |
| POST | `/navigation` | 是 | 记录首次导航任务 |
| POST | `/share` | 是 | 记录分享任务 |
| POST | `/rewards/{id}/claim` | 是 | 领取头衔补给 |
| POST | `/pet/care` | 是 | 消耗背包物品：投喂 / 陪玩 / 清洁 |
| POST | `/pet/shop` | 是 | 用便便币兑换三种养成物品 |
| PATCH | `/pet` | 是 | 给屎壳郎改名 |
| POST | `/posts` | 是 | 发布圈子动态 |
| POST | `/posts/{id}/like` | 是 | 点赞/取消点赞动态 |
| GET | `/toilets` | 否 | 厕所设施目录（队友合并点） |
| GET | `/zodiacs` | 否 | 十二生肖奶蛙元数据 |

---

## 2. 认证

### POST `/auth/register`

```json
{
  "account": "naiwa_2005",
  "nickname": "拉屎大王",
  "password": "abc12345",
  "birthday": "2005-09-17",
  "college": "信息工程学院"
}
```

- `account` 唯一，2–24 字符，不能有空格或斜杠。
- `nickname` 2–12 个汉字/字符。
- `password` 6–72 位，服务端使用 **PBKDF2-HMAC-SHA256 + 16 字节随机盐 + 120,000 次迭代**。
- `birthday` 可选（但前端目前作为领取生肖奶蛙的引导项）；格式 `YYYY-MM-DD`。
- 注册成功：`201`，写入 session cookie。

### POST `/auth/login`

```json
{ "account": "shibajun", "password": "123456" }
```

### POST `/auth/guest`

请求体 `{}`。创建一个独立游客账号，初始 Lv.3、宠物幼虫期，方便未注册用户体验。

### GET `/session`

已登录：

```json
{ "authenticated": true, "profile": { "...": "完整 Profile" } }
```

未登录：

```json
{ "authenticated": false }
```

---

## 3. Profile 结构

`GET /me` 返回：

```json
{
  "profile": {
    "user": {
      "id": "u_demo",
      "name": "拉屎大王",
      "handle": "poop_king_0412",
      "account": "shibajun",
      "signature": "已为 12 个坑位留下足迹……",
      "avatarId": "frog-peace",
      "birthday": "2005-09-17",
      "college": "新闻与传播学院",
      "campus": "前湖校区 · 北院",
      "joined": "2026-08-12",
      "intimacy": 750,
      "streak": 7,
      "isGuest": false,
      "favorites": ["t-main", "t-library", "t-hospital"],
      "stats": { "checkins": 12, "likes": 345, "reviews": 8 }
    },
    "level": {
      "level": 4,
      "title": "飞沙走石",
      "threshold": 520,
      "icon": "🌀",
      "desc": "打卡成瘾，走路都带风。",
      "perk": "解锁「比耶奶蛙」",
      "next": { "level": 5, "title": "喷射战士", "threshold": 800 },
      "progress": 82.14,
      "remaining": 50
    },
    "zodiac": {
      "id": "rooster",
      "name": "鸡",
      "chen": "酉鸡",
      "element": "金",
      "trait": "准时、自律，连上厕所都有固定时间表。",
      "lucky": "幸运色：正红；幸运方位：正西",
      "image": "assets/zodiac/rooster.webp",
      "birth": "2005-09-17"
    },
    "reviews": [],
    "tasks": [],
    "badges": [],
    "rewards": [],
    "pet": {
      "name": "壳壳",
      "points": 4,
      "dailyEarned": 2,
      "inventory": { "snack": 1, "toy": 1, "bubble": 0 }
    },
    "toiletBonds": [
      {
        "toiletId": "t-main",
        "name": "主教学楼 1F 东侧公厕",
        "landmark": "主教学楼",
        "intimacy": 70,
        "level": 3,
        "title": "熟客",
        "nextThreshold": 120,
        "progress": 16,
        "checkins": 4,
        "streak": 3,
        "lastCheckin": "2026-10-23",
        "todayChecked": false
      }
    ],
    "petItems": [],
    "toilets": [],
    "posts": [],
    "notices": [],
    "services": [],
    "campus": {},
    "closestToilet": {},
    "meta": { "version": "2.0.0", "serverNow": "2026-10-23T21:00:00+08:00", "year": 2026 }
  }
}
```

### 前端渲染约定

- `reviews[].date` 已格式化（`10-23 18:04`），`likes` 已合并，`liked` 是当前用户视角。
- `tasks[]` 包含 `progress / claimed / canClaim`，前端只负责按钮状态，不再自己算奖励。
- 每日任务按本地自然日重置：服务端内部比较 `taskDate`，换日后 `tasks` 在响应中显示为 0，下一次写操作会把重置落盘。
- `badges[]` 由服务端根据 stats + 头衔积分计算。
- `pet.stage` 是服务端算好的五阶段对象，含 SVG 地址。
- `toilets[]` 是完整设施目录；地图、打卡、排行榜共用这一份数据。

### 3.1 两个“亲密度”不要混

| 字段 | 含义 | 用途 |
| --- | --- | --- |
| `user.intimacy` | 头衔积分（历史字段名保留为 intimacy） | Lv.1–7 头衔、头像、徽章、补给 |
| `toiletBonds[]` | 对某一个具体厕所的坑位亲密度 | 便便币、连续打卡、地图/主页关系展示 |
| `pet.points` | 便便币 | 在壳壳小卖部兑换奶屎球/逗虫棒/泡泡刷 |

坑位亲密度等级：

| 等级 | 称号 | 门槛 |
| --- | --- | --- |
| 1 | 点头之交 | 0 |
| 2 | 眼熟厕友 | 20 |
| 3 | 熟客 | 60 |
| 4 | 老坑友 | 120 |
| 5 | 本命坑 | 200 |

> 前端文案把 `user.intimacy` 显示为「头衔积分」，把 `toiletBonds[].intimacy` 显示为「坑位亲密度」，避免两个概念被误读成一个。

---

## 4. 打卡 / 打分

### POST `/checkins`

```json
{
  "toiletId": "t-main",
  "rating": 5,
  "tags": ["有纸", "干净", "无障碍"],
  "text": "地面干净、纸量充足、镜子很亮，唯一的缺点是香得像酒店大堂。"
}
```

服务端行为：

1. 校验 `toiletId` 在设施目录中。
2. 校验评分 1–5，标签最多 4 个，评价最多 300 字。
3. `checkins + 1`。
4. **头衔积分 +30**；如果评价 ≥10 个字，再 **+20**。
5. 新增一条 Review；昵称和头像使用当前快照。
6. 任务 `checkin` 必定完成；有 10 字评价时 `review` 完成。
7. 更新全站连续打卡天数。
8. **坑位亲密度**：只有该厕所“每日第一次打卡”才结算。
   - 连续天数 +1（断签重置为 1）；
   - 坑位亲密度增加 `10 + 连续天数 × 2`，单次上限 20；
   - 获得便便币 `1 +（连续≥3 天 ? 1 : 0）+（坑位等级≥3 ? 1 : 0）`，最多 3 枚；
   - 同日重复打卡同一厕所不再发坑位亲密度/便便币，只新增评价，头衔分降为 +10，防止刷分。
9. 如果跨头衔等级，返回 `levelUp`。

返回 `201`：

```json
{
  "profile": { "...": "最新完整 Profile" },
  "levelUp": { "level": 5, "title": "喷射战士" },
  "gained": 50,
  "message": "高质量打卡成功，头衔分 +50 · 与「主教学楼」亲密度 +18 · 便便币 +3 · 关系升级为「熟客」"
}
```

前端收到 `levelUp` 时播放升级弹窗和彩纸，不需要再次计算。  
`message` 可直接展示在 toast 中；坑位亲密度和便便币的具体数值也在完整 profile 里。

---

## 5. 评价 / 动态 / 任务

### POST `/favorites`

```json
{ "toiletId": "t-library" }
```

切换当前用户对该坑位的收藏状态，返回完整 profile。个人中心的「我的收藏」和地图详情里的爱心共用这份数据。

### POST `/reviews/{id}/like`

请求体 `{}`。服务端根据 `user.LikedReviews` 记录幂等切换，返回最新 Profile。

### POST `/tasks/{id}/claim`

任务 ID：

- `checkin`
- `review`
- `navigate`
- `share`

服务端检查 `progress >= target` 且未领取，发放头衔积分奖励；不会直接增加宠物成长。

### POST `/navigation`

```json
{ "toiletId": "t-library" }
```

第一次调用将 `navigate` 任务设为完成并 +10 头衔分；之后只返回 profile，不重复加分。  
当前是 H5 演示：不调用浏览器 GPS，地图上的「当前定位」和「导航」都是假数据/模拟路线。

### POST `/posts`

```json
{ "text": "今天在图书馆发现一个带窗的坑位……" }
```

文本 2–220 字。新动态会出现在所有用户圈子顶部。

### POST `/posts/{id}/like`

请求体 `{}`，切换当前用户点赞。

---

## 6. 头像 / 补给 / 宠物

### PATCH `/me/avatar`

```json
{ "avatarId": "frog-shy" }
```

服务端根据当前 Level 校验 `internal/game.AvatarLevels`：

```text
milk-poop         Lv.1
frog-wave         Lv.2
frog-think        Lv.3
frog-peace        Lv.4
milk-poop-king    Lv.5
frog-angel        Lv.6
frog-shy          Lv.6
milk-poop-saint   Lv.7
frog-paint        Lv.7
```

### POST `/rewards/{id}/claim`

`id` 为 `1 / 2 / 3`，分别要求 Lv.3 / Lv.5 / Lv.5。领取状态持久化到 `rewardsClaimed`。

### POST `/pet/shop`

用便便币兑换三类养成物品：

```json
{ "item": "snack" }
```

| item | 物品 | 对应动作 | 价格 |
| --- | --- | --- | --- |
| `snack` | 奶屎球 🍡 | `feed` | 1 便便币 |
| `toy` | 逗虫棒 🎾 | `play` | 1 便便币 |
| `bubble` | 泡泡刷 🫧 | `clean` | 1 便便币 |

便便币只能通过“某个厕所的每日首次打卡”获得，不在前端本地生成。

### POST `/pet/care`

```json
{ "action": "feed" }
```

**不再有免费的每日 5 次**。每次照顾必须消耗背包里的对应物品：

| action | 消耗 | 成长 | 饥饿 | 心情 | 清洁 |
| --- | --- | --- | --- | --- | --- |
| feed | 奶屎球 ×1 | +8 | +15 | +3 | -4 |
| play | 逗虫棒 ×1 | +6 | -4 | +15 | -4 |
| clean | 泡泡刷 ×1 | +5 | 0 | +2 | +25 |

物品不足返回 `409`：

```json
{ "error": "背包里没有奶屎球，先去壳壳小卖部用便便币兑换" }
```

阶段：

| 阶段 | 名称 | 成长值 |
| --- | --- | --- |
| 1 | 蛋期 | 0–79 |
| 2 | 幼虫期 | 80–219 |
| 3 | 蛹期 | 220–479 |
| 4 | 成虫期 | 480–899 |
| 5 | 王期 | 900+ |

### PATCH `/pet`

```json
{ "name": "壳壳" }
```

1–8 个字。

---

## 7. 设施目录（给队友的共享接口）

### GET `/toilets`

```json
{
  "toilets": [
    {
      "id": "t-main",
      "name": "主教学楼 1F 东侧公厕",
      "landmark": "主教学楼",
      "area": "智慧之眼 · 一层东侧走廊",
      "building": "主教学楼",
      "floor": "1F",
      "distance": 90,
      "rating": 4.8,
      "reviewCount": 46,
      "stalls": 14,
      "hasPaper": true,
      "accessible": true,
      "open24h": false,
      "babyRoom": false,
      "openHours": "06:30–22:30",
      "tags": ["有纸", "坑位多", "近"],
      "notes": "下课高峰……",
      "photos": ["assets/toilets/main-1.webp"],
      "floorPlan": "assets/toilets/main-1f.webp",
      "accessibleType": "无障碍",
      "x": 42,
      "y": 42,
      "report": "3 分钟前有厕友补纸",
      "updatedAt": "刚刚"
    }
  ],
  "disclaimer": "校园设施数据为比赛演示采集……"
}
```

合并原则：

- **列表 / 楼层 / 无障碍 / 图片导航 / 坑位数量 / 备注**：全部扩展 `model.Toilet` 字段，再替换 `internal/campus` 的数据源，前端地图自动展示。
- **打分 / 求助**：新增字段前先看 `model.Review`；求助建议独立 `HelpRequest`，不要塞进 Review。
- **地图坐标**：目前 `x/y` 是百分比示意坐标；接入真实 GIS 后可新增 `lat/lng`，保留 x/y 兜底。
- **搜索 / 筛选**：前端对 `name / landmark / area / tags / hasPaper / accessible / open24h / stalls / babyRoom` 做客户端过滤；如果数据量大，后续再交给服务端查询。

---

## 8. 生肖

`GET /zodiacs` 返回 12 个生肖的元数据（名称、地支、图片、性格）。

生日 → 生肖的计算在 `internal/game/zodiac.go`，使用 1980–2035 的中国农历春节表，例如：

```
2005-02-08 → 猴
2005-02-09 → 鸡（春节当天）
2024-02-09 → 兔
2024-02-10 → 龙
```

> 这套表用于前端演示；正式上线建议接入专业农历库。

---

## 9. 数据与安全

- 当前存储：`data/naiwa.json`，原子写入（临时文件 + rename）。
- 密码：PBKDF2-HMAC-SHA256（标准库实现），不存明文。
- Session：内存 Map；服务重启后需要重新登录（数据仍在）。
- 请求体上限 1 MB。
- 修改类请求检查 `Origin`，同源才允许。
- 响应头包含 CSP、X-Frame-Options、X-Content-Type-Options。
- `data/` 应在 `.gitignore` 中，不要提交真实用户数据。

---

## 10. 团队合并方式

```go
// cmd/server/main.go
handler := api.New(store, webDir)

// 队友在自己的 package 里拿到同一个 mux 之后注册：
// GET  /api/toilets        列表 / 楼层 / 无障碍 / 坑位 / 备注
// POST /api/help           求纸广播
// POST /api/reviews/{id}/replies  评论
// POST /api/reviews/{id}/report   报错
```

建议不要让每个模块起独立前端；保留一个 `state.profile` 主状态，任何 mutation 都返回完整 profile，前端统一 `renderAll()` 刷新。详细的分工与冲突处理见 [合并指南.md](合并指南.md)。
