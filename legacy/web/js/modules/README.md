# 前端模块接入位

这里放“另外两位同学”的页面或小组件，不修改主程序的用户、亲密度、宠物和路由逻辑。

## 已预埋的 slot

| slot | 位置 | 默认状态 |
| --- | --- | --- |
| `home-extra` | 今日首页「校园服务」下方 | 已放一个虚拟「坑友周榜」示例 |
| `profile-extra` | 个人主页数据卡下方 | 空插槽，给评分/求助扩展 |
| `map-extra` | 地图详情与附近列表下方 | 空插槽，给楼层/无障碍/图片导航扩展 |

在 `app.js` 中对应：

```html
<div data-module-slot="home-extra"></div>
```

`renderAll()` 完成页面渲染后会调用：

```js
mod.mount(slotElement, {
  profile,      // 服务端返回的完整 Profile
  data,         // window.NAIWA_DATA
  api,          // window.NAIWA_API
  toast,
  switchTab,
  bondFor,
  avatarFor,
  escapeHtml
});
```

## 接入方式

在 `web/js/modules/` 新建一个 JS 文件，并在 `index.html` 的 `app.js` 之前引入：

```html
<script src="js/modules/facilities-widget.js"></script>
<script src="js/app.js"></script>
```

```js
(function () {
  const modules = (window.NAIWA_MODULES = window.NAIWA_MODULES || {});
  modules["map-extra"] = {
    mount(el, ctx) {
      el.innerHTML = `<section class="team-module">...你的 HTML...</section>`;
      // 可以用 ctx.api 调 Go 接口
      // ctx.api.toilets().then(...)
    }
  };
})();
```

## 规则

1. 不改 `state.profile` 的内部结构；如果需要用户数据，直接用 `ctx.profile`。
2. 需要刷新用户数据时调用 `ctx.api.me()`，或让后端 mutation 返回完整 profile 后由主程序刷新。
3. 业务 API 统一放在 `web/js/api.js`，不要各自写一套 fetch / localStorage。
4. 颜色和圆角复用 `web/css/styles.css` 与 `web/css/v2.css` 的变量，避免出现第四套 UI。
5. 插槽内容必须能容忍 `profile` 为空；主程序只在登录后挂载。
6. 地图详情若需要真实楼层 / 图片导航，优先扩展 Go 的 `model.Toilet`，前端只读字段，不在组件里硬编码假数据。

## 示例代码说明

`team-slots.js` 的「坑友周榜」完全使用虚拟数据，用来演示：

- 如何在现有视觉体系里挂一个卡片；
- 如何读取当前用户积分；
- 如何通过 `data-action` 复用主程序的地图跳转；
- 后续可以把它替换为 `/api/leaderboard` 的真实返回。

> 这是接入示例，不是主程序业务。合并时队友可直接替换 `team-slots.js` 或新增自己的模块文件。
