/* =========================================================
   团队页面接入示例 · TEAM SLOTS
   这个文件不是“主程序”，而是给另外两位同学演示如何把自己的模块
   挂到现有主页里。只要保留 mount(el, ctx) 这个入口，内部可以换成
   你们自己的 React/Vue 挂载、原生渲染或 fetch 数据。

   已预留的插槽：
   - home-extra     首页“校园服务”下方的扩展位
   - profile-extra  个人主页数据卡下方的扩展位
   - map-extra      地图详情卡下方的扩展位（目前故意留空）
   ========================================================= */
(function () {
  const modules = (window.NAIWA_MODULES = window.NAIWA_MODULES || {});

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  modules["home-extra"] = {
    mount(el, ctx) {
      const data = ctx.data;
      const me = ctx.profile;
      const rows = data.friendRanking.slice();
      rows.push({
        name: me.user.name,
        emoji: "🐸",
        points: me.user.intimacy,
        badge: `Lv.${me.level.level} ${me.level.title}`,
        trend: "我",
        me: true
      });
      rows.sort((a, b) => b.points - a.points);
      const top = rows.slice(0, 5);
      const myRank = rows.findIndex((row) => row.me) + 1;
      el.innerHTML = `<section class="team-module">
        <div class="team-module__head">
          <div><span class="page-kicker">COMMUNITY · 坑友周榜</span><h3>本周谁离厕所最近</h3></div>
          <span class="team-module__tag">演示数据</span>
        </div>
        <div class="team-rank-list">
          ${top.map((row, index) => `<div class="team-rank ${row.me ? "is-me" : ""}">
            <span class="team-rank__no">${String(index + 1).padStart(2, "0")}</span>
            <span class="team-rank__avatar">${row.emoji}</span>
            <span class="team-rank__copy"><strong>${escapeHtml(row.name)}${row.me ? "（我）" : ""}</strong><span>${escapeHtml(row.badge)}</span></span>
            <span class="team-rank__score">${row.points}<small>💩</small></span>
            <span class="team-rank__trend">${escapeHtml(row.trend)}</span>
          </div>`).join("")}
        </div>
        <div class="team-module__foot"><span>我的本周排名 <b>#${myRank}</b></span><button type="button" data-action="go-map">去地图刷亲密度 ${ctx.escapeHtml("→")}</button></div>
        <p class="team-module__note">榜单为演示数据；接入真实排行榜接口后会自动更新。</p>
      </section>`;
    }
  };

  // 留空但不删除：队友 A 可在这里接入楼层、无障碍、图片导航扩展。
  modules["map-extra"] = {
    mount() { /* intentionally empty */ }
  };

  // 留空但不删除：队友 B 可在这里接入“本周贡献 / 求助记录 / 成就扩展”。
  modules["profile-extra"] = {
    mount() { /* intentionally empty */ }
  };
})();
