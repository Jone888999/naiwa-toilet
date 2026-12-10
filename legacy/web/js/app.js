/* =========================================================
   奶蛙寻厕 v2 · 南昌大学前湖校区
   前端只负责展示与交互，用户、亲密度、评价、任务、宠物、社区全部由 Go API 持久化。
   ========================================================= */
(function () {
  "use strict";

  const DATA = window.NAIWA_DATA;
  const API = window.NAIWA_API;
  if (!DATA || !API) throw new Error("奶蛙缺少 data.js / api.js");

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const LARGE_KEY = "naiwa-ui-large";
  const THEME_KEY = "naiwa-theme";
  const CNY = {
    1980:"1980-02-16",1981:"1981-02-05",1982:"1982-01-25",1983:"1983-02-13",1984:"1984-02-02",
    1985:"1985-02-20",1986:"1986-02-09",1987:"1987-01-29",1988:"1988-02-17",1989:"1989-02-06",
    1990:"1990-01-27",1991:"1991-02-15",1992:"1992-02-04",1993:"1993-01-23",1994:"1994-02-10",
    1995:"1995-01-31",1996:"1996-02-19",1997:"1997-02-07",1998:"1998-01-28",1999:"1999-02-16",
    2000:"2000-02-05",2001:"2001-01-24",2002:"2002-02-12",2003:"2003-02-01",2004:"2004-01-22",
    2005:"2005-02-09",2006:"2006-01-29",2007:"2007-02-18",2008:"2008-02-07",2009:"2009-01-26",
    2010:"2010-02-14",2011:"2011-02-03",2012:"2012-01-23",2013:"2013-02-10",2014:"2014-01-31",
    2015:"2015-02-19",2016:"2016-02-08",2017:"2017-01-28",2018:"2018-02-16",2019:"2019-02-05",
    2020:"2020-01-25",2021:"2021-02-12",2022:"2022-02-01",2023:"2023-01-22",2024:"2024-02-10",
    2025:"2025-01-29",2026:"2026-02-17",2027:"2027-02-06",2028:"2028-01-26",2029:"2029-02-13",
    2030:"2030-02-03",2031:"2031-01-23",2032:"2032-02-11",2033:"2033-01-31",2034:"2034-02-19",
    2035:"2035-02-08"
  };

  const els = {
    screen: $("#screen"),
    login: $("#loginView"),
    app: $("#appView"),
    offline: $("#offlinePanel"),
    scroll: $("#appScroll"),
    loginForm: $("#loginForm"),
    registerForm: $("#registerForm"),
    loginPanel: $("#loginPanel"),
    registerPanel: $("#registerPanel"),
    loginError: $("#loginError"),
    registerError: $("#registerError"),
    modal: $("#modalRoot"),
    toast: $("#toastRegion"),
    boot: $("#bootLoader")
  };

  const state = {
    profile: null,
    tab: "today",
    selectedToilet: "",
    mapFilter: "全部",
    mapQuery: "",
    reviewFilter: "全部",
    urgency: 55,
    authTab: "login",
    theme: "butter",
    locationId: "main",
    busy: false
  };

  let lastFocus = null;
  let toastTimer = null;
  let bootHidden = false;
  let pendingLevelTimer = null;

  /* ---------- utils ---------- */

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  function icon(name, className = "") {
    return `<svg class="icon ${className}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  }

  function formatNumber(value) {
    return Number(value || 0).toLocaleString("zh-CN");
  }

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function todayCN() {
    const d = new Date();
    return {
      monthDay: `${pad(d.getMonth() + 1)}.${pad(d.getDate())}`,
      weekday: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][d.getDay()],
      full: `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`
    };
  }

  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return "凌晨好";
    if (h < 11) return "早上好";
    if (h < 14) return "中午好";
    if (h < 18) return "下午好";
    return "晚上好";
  }

  function avatarFor(id) {
    return DATA.avatars.find((item) => item.id === id) || DATA.avatars[0];
  }

  function zodiacFor(id) {
    return DATA.zodiacs.find((item) => item.id === id) || null;
  }

  function currentZodiac() {
    const p = state.profile;
    if (!p || !p.zodiac) return null;
    return { ...(zodiacFor(p.zodiac.id) || {}), ...p.zodiac };
  }

  function selectedToilet() {
    const p = state.profile;
    if (!p) return null;
    return p.toilets.find((item) => item.id === state.selectedToilet) || p.closestToilet || p.toilets[0] || null;
  }

  function profile() {
    return state.profile;
  }

  function canUse() {
    if (state.profile) return true;
    showLogin();
    showToast("请先登录，奶蛙不认识你。", "🔒");
    return false;
  }

  function getAvatarMarkup(avatar, extra = "") {
    return `<img class="${avatar.cutout ? "" : "is-photo"} ${extra}" src="${avatar.img}" alt="${escapeHtml(avatar.name)}" loading="lazy">`;
  }

  function poopRating(rating, max = 5) {
    const filled = Math.max(0, Math.min(max, Math.round(Number(rating) || 0)));
    let html = "";
    for (let i = 0; i < max; i += 1) {
      html += `<span class="${i < filled ? "" : "is-empty"}">💩</span>`;
    }
    return `<span class="poop-rating" role="img" aria-label="${filled} 坨便便，满分 ${max} 坨">${html}</span>`;
  }

  function urgencyLabel(value) {
    return DATA.mood.urgencyLevels.find((item) => value <= item.max) || DATA.mood.urgencyLevels[DATA.mood.urgencyLevels.length - 1];
  }

  function zodiacFromBirthday(raw) {
    if (!raw) return null;
    const date = new Date(`${raw}T00:00:00`);
    if (Number.isNaN(date.getTime())) return null;
    let year = date.getFullYear();
    const cny = CNY[year] ? new Date(`${CNY[year]}T00:00:00`) : null;
    if (cny && date < cny) year -= 1;
    const index = ((year - 4) % 12 + 12) % 12;
    return DATA.zodiacs[index] || null;
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) { /* fall through */ }
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch (error) { return false; }
  }

  function setLargeMode(enabled) {
    document.body.classList.toggle("ui-large", enabled);
    try { localStorage.setItem(LARGE_KEY, enabled ? "1" : "0"); } catch (error) {}
  }

  function largeModeEnabled() {
    return document.body.classList.contains("ui-large");
  }

  function applyTheme(theme) {
    const valid = DATA.themes.some((item) => item.id === theme) ? theme : "butter";
    state.theme = valid;
    document.documentElement.dataset.theme = valid;
    try { localStorage.setItem(THEME_KEY, valid); } catch (error) {}
  }

  function bondFor(toiletId) {
    if (!profile()) return null;
    return profile().toiletBonds.find((bond) => bond.toiletId === toiletId) || null;
  }

  function petItemForAction(action) {
    return DATA.careActions.find((item) => item.id === action) || null;
  }

  function petStock(itemId) {
    const inventory = profile().pet.inventory || {};
    return Number(inventory[itemId] || 0);
  }

  function currentLocation() {
    return DATA.fakeLocations.find((item) => item.id === state.locationId) || DATA.fakeLocations[0];
  }

  function favoriteIds() {
    return (profile() && profile().user.favorites) || [];
  }

  function favoriteToilets() {
    const ids = favoriteIds();
    return (profile() ? profile().toilets : []).filter((toilet) => ids.includes(toilet.id));
  }

  function isFavorite(toiletId) {
    return favoriteIds().includes(toiletId);
  }

  function communityRank() {
    const rows = DATA.friendRanking.map((row) => ({ ...row, me: false }));
    rows.push({ name: profile().user.name, points: profile().user.intimacy, me: true });
    rows.sort((a, b) => b.points - a.points);
    return rows.findIndex((row) => row.me) + 1;
  }

  /* ---------- toast / modal / confetti ---------- */

  function showToast(message, emoji = "💩", duration = 2400) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<span class="toast__emoji" aria-hidden="true">${emoji}</span><span>${escapeHtml(message)}</span>`;
    while (els.toast.firstElementChild) els.toast.firstElementChild.remove();
    els.toast.appendChild(toast);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add("is-out");
      setTimeout(() => toast.remove(), 220);
    }, duration);
  }

  function burstConfetti() {
    const emojis = ["💩", "✨", "🧻", "⚡", "🚽", "🌟", "🐞"];
    for (let i = 0; i < 28; i += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      piece.style.left = `${6 + Math.random() * 88}%`;
      piece.style.setProperty("--size", `${12 + Math.random() * 18}px`);
      piece.style.setProperty("--duration", `${2 + Math.random() * 1.6}s`);
      piece.style.setProperty("--delay", `${Math.random() * 0.35}s`);
      piece.style.setProperty("--drift", `${-70 + Math.random() * 140}px`);
      els.screen.appendChild(piece);
      setTimeout(() => piece.remove(), 4000);
    }
  }

  function openModal({ title, subtitle = "", body = "", className = "" }) {
    if (els.modal.hidden) lastFocus = document.activeElement;
    els.modal.hidden = false;
    els.modal.innerHTML = `
      <div class="modal-sheet ${className}" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div class="modal-grabber" aria-hidden="true"></div>
        <div class="modal-head">
          <div><h2 id="modalTitle">${escapeHtml(title)}</h2>${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ""}</div>
          <button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">${icon("close")}</button>
        </div>
        ${body}
      </div>`;
    document.body.classList.add("is-modal-open");
    requestAnimationFrame(() => {
      const target = $(".modal-close", els.modal) || $("button, input, textarea", els.modal);
      if (target) target.focus({ preventScroll: true });
    });
  }

  function closeModal() {
    if (els.modal.hidden) return;
    els.modal.hidden = true;
    els.modal.innerHTML = "";
    document.body.classList.remove("is-modal-open");
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
    lastFocus = null;
  }

  function setBusy(button, busy, label = "处理中…") {
    if (!button) return;
    if (busy) {
      button.dataset.label = button.innerHTML;
      button.disabled = true;
      button.innerHTML = `<span class="button-loader-dot"></span><span>${escapeHtml(label)}</span>`;
    } else {
      button.disabled = false;
      button.innerHTML = button.dataset.label || button.innerHTML;
    }
  }

  function showBoot() {
    if (!els.boot) return;
    bootHidden = false;
    els.boot.hidden = false;
    els.boot.classList.remove("is-hidden");
  }

  function hideBoot() {
    if (!els.boot || bootHidden) return;
    bootHidden = true;
    els.boot.classList.add("is-hidden");
    setTimeout(() => { if (els.boot) els.boot.hidden = true; }, 460);
  }

  function showOffline(reason = "") {
    if (!els.modal.hidden) closeModal();
    els.login.classList.remove("is-active");
    els.app.classList.remove("is-active");
    els.login.hidden = true;
    els.app.hidden = true;
    els.offline.hidden = false;
    if (reason) {
      const note = $(".offline-note", els.offline);
      if (note) note.innerHTML += `<br><span class="offline-error">${escapeHtml(reason)}</span>`;
    }
    hideBoot();
  }

  function showLogin() {
    if (!els.modal.hidden) closeModal();
    state.profile = null;
    els.offline.hidden = true;
    els.app.classList.remove("is-active");
    els.app.hidden = true;
    els.login.hidden = false;
    els.login.classList.add("is-active");
    state.tab = "today";
    switchAuthTab(state.authTab);
    setTimeout(() => $("#loginId")?.focus({ preventScroll: true }), 220);
  }

  function showApp() {
    els.offline.hidden = true;
    els.login.classList.remove("is-active");
    els.login.hidden = true;
    els.app.hidden = false;
    els.app.classList.add("is-active");
    state.tab = "today";
    renderAll({ preserveScroll: false });
    switchTab("today");
    hideBoot();
  }

  /* ---------- API plumbing ---------- */

  function handleError(error) {
    console.warn(error);
    if (error && error.status === 401) {
      closeModal();
      state.profile = null;
      showLogin();
      showToast("登录过期了，再进一次吧。", "🔐", 2600);
      return;
    }
    if (error && error.status === 0) {
      closeModal();
      showOffline(error.message);
      return;
    }
    showToast(error.message || "奶蛙滑倒了，请稍后再试", "⚠️", 3000);
  }

  function applyResponse(response, { toast = true, close = false, levelDelay = 420 } = {}) {
    if (close) closeModal();
    if (response && response.profile) {
      setProfile(response.profile);
      renderAll({ preserveScroll: true });
      window.dispatchEvent(new CustomEvent("naiwa:profile", { detail: response.profile }));
    }
    if (response && response.levelUp) {
      clearTimeout(pendingLevelTimer);
      pendingLevelTimer = setTimeout(() => showLevelUp(response.levelUp), levelDelay);
    }
    if (toast && response && response.message) {
      showToast(response.message, response.levelUp ? "✨" : "💩", 2500);
    }
  }

  function setProfile(profile) {
    state.profile = profile;
    if (!state.selectedToilet && profile.closestToilet) state.selectedToilet = profile.closestToilet.id;
    if (profile.toilets && !profile.toilets.some((t) => t.id === state.selectedToilet)) {
      state.selectedToilet = profile.closestToilet?.id || profile.toilets[0]?.id || "";
    }
  }

  async function checkSession() {
    try {
      const response = await API.session();
      if (response && response.authenticated && response.profile) {
        setProfile(response.profile);
        showApp();
      } else {
        showLogin();
        hideBoot();
      }
    } catch (error) {
      if (error.status === 0) showOffline("浏览器无法访问 /api/session。");
      else { showLogin(); hideBoot(); }
    }
  }

  /* ---------- auth ---------- */

  function switchAuthTab(tab) {
    state.authTab = tab;
    const isRegister = tab === "register";
    $(".auth-tabs")?.classList.toggle("is-register", isRegister);
    $("#loginTab").classList.toggle("is-active", !isRegister);
    $("#registerTab").classList.toggle("is-active", isRegister);
    $("#loginTab").setAttribute("aria-selected", String(!isRegister));
    $("#registerTab").setAttribute("aria-selected", String(isRegister));
    els.loginPanel.hidden = isRegister;
    els.registerPanel.hidden = !isRegister;
    els.loginPanel.classList.toggle("is-active", !isRegister);
    els.registerPanel.classList.toggle("is-active", isRegister);
    els.loginError.textContent = "";
    els.registerError.textContent = "";
    const eyebrow = $("#authEyebrow");
    const title = $("#authTitle");
    const subtitle = $("#authSubtitle");
    if (eyebrow) eyebrow.textContent = isRegister ? "NEW FRIEND · 先领一卷纸" : "WELCOME BACK · 前湖见";
    if (title) title.textContent = isRegister ? "新厕友，报个到" : "欢迎回来，厕友";
    if (subtitle) subtitle.textContent = isRegister ? "填上生日，领取你的本命生肖奶蛙。" : "登录后，奶蛙替你记住前湖的每一个坑位。";
  }

  async function handleLogin(event) {
    event.preventDefault();
    const account = $("#loginId").value.trim();
    const password = $("#loginPassword").value;
    els.loginError.textContent = "";
    if (!account) {
      els.loginError.textContent = "先留个名号，奶蛙才知道你是谁。";
      $("#loginId").focus();
      return;
    }
    if (password.length < 6) {
      els.loginError.textContent = "暗号至少 6 位，别拿 123 糊弄奶蛙。";
      $("#loginPassword").focus();
      return;
    }
    setBusy($("#loginForm button[type=submit]"), true, "正在验证 Go 服务…");
    try {
      const response = await API.login(account, password);
      setProfile(response.profile);
      showApp();
      showToast(response.message || "欢迎回来", "🐸");
    } catch (error) {
      els.loginError.textContent = error.message || "登录失败";
      if (error.status === 0) showOffline(error.message);
    } finally {
      setBusy($("#loginForm button[type=submit]"), false);
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    const nickname = $("#registerName").value.trim();
    const account = $("#registerAccount").value.trim();
    const password = $("#registerPassword").value;
    const birthday = $("#registerBirthday").value;
    const college = $("#registerCollege").value.trim();
    els.registerError.textContent = "";
    if (nickname.length < 2 || nickname.length > 12) {
      els.registerError.textContent = "昵称要 2–12 个字。"; $("#registerName").focus(); return;
    }
    if (!account || account.length < 2 || /[\s/\\]/.test(account)) {
      els.registerError.textContent = "登录 ID 要 2–24 个字符，不能有空格或斜杠。"; $("#registerAccount").focus(); return;
    }
    if (password.length < 6) {
      els.registerError.textContent = "暗号至少 6 位。"; $("#registerPassword").focus(); return;
    }
    if (!birthday) {
      els.registerError.textContent = "填上生日，才能领取生肖奶蛙。";
      $("#registerBirthday").focus();
      return;
    }
    if (!$("#agreeTerms").checked) {
      els.registerError.textContent = "先同意《厕友公约》，奶蛙才敢放你进去。";
      return;
    }
    setBusy($("#registerForm button[type=submit]"), true, "正在为你占坑…");
    try {
      const response = await API.register({ nickname, account, password, birthday, college });
      setProfile(response.profile);
      showApp();
      showToast("注册成功，新人礼包 +100 头衔分", "🎁", 2600);
      setTimeout(() => openWelcomeModal(), 420);
    } catch (error) {
      els.registerError.textContent = error.message || "注册失败";
      if (error.status === 0) showOffline(error.message);
    } finally {
      setBusy($("#registerForm button[type=submit]"), false);
    }
  }

  async function handleGuest() {
    setBusy($("#guestButton"), true, "正在开游客通道…");
    try {
      const response = await API.guest();
      setProfile(response.profile);
      showApp();
      showToast("游客通道已开启，今天也要拉得漂亮。", "🐸");
    } catch (error) {
      showToast(error.message || "游客通道堵塞", "⚠️");
      if (error.status === 0) showOffline(error.message);
    } finally {
      setBusy($("#guestButton"), false);
    }
  }

  function updateZodiacPreview(dateValue, previewId = "zodiacPreview") {
    const preview = document.getElementById(previewId);
    if (!preview) return;
    const zodiac = zodiacFromBirthday(dateValue);
    if (!zodiac) {
      preview.hidden = true;
      return;
    }
    preview.hidden = false;
    const img = $("img", preview);
    if (img) { img.src = zodiac.image; img.alt = `${zodiac.chen}生肖奶蛙`; }
    const name = $("#zodiacPreviewName", preview) || $("#editZodiacName");
    const text = $("#zodiacPreviewText", preview) || $("#editZodiacText");
    const chen = $("#zodiacPreviewChen", preview) || $("#editZodiacChen");
    if (name) name.textContent = `${zodiac.name} · ${zodiac.chen}`;
    if (text) text.textContent = zodiac.trait;
    if (chen) chen.textContent = zodiac.chen.slice(-1);
  }

  /* ---------- page chrome ---------- */

  function renderAll({ preserveScroll = true } = {}) {
    if (!state.profile) return;
    const scrollTop = els.scroll.scrollTop;
    $("#page-today").innerHTML = renderTodayPage();
    $("#page-circle").innerHTML = renderCirclePage();
    $("#page-life").innerHTML = renderLifePage();
    $("#page-map").innerHTML = renderMapPage();
    $("#page-me").innerHTML = renderProfilePage();
    togglePage();
    renderExtensionSlots();
    if (preserveScroll) requestAnimationFrame(() => { els.scroll.scrollTop = scrollTop; });
  }

  // 队友的页面 / 小组件挂载点。详见 web/js/modules/README.md。
  function renderExtensionSlots() {
    if (!state.profile) return;
    $$("[data-module-slot]").forEach((slot) => {
      const name = slot.dataset.moduleSlot;
      const mod = window.NAIWA_MODULES && window.NAIWA_MODULES[name];
      slot.innerHTML = "";
      if (!mod || typeof mod.mount !== "function") return;
      try {
        mod.mount(slot, {
          profile: state.profile,
          data: DATA,
          api: API,
          toast: showToast,
          switchTab,
          bondFor,
          avatarFor,
          escapeHtml
        });
      } catch (error) {
        console.warn("模块挂载失败", name, error);
      }
    });
  }

  function togglePage() {
    $$(".tab-page").forEach((page) => { page.hidden = page.dataset.page !== state.tab; });
    $$(".tabbar__item").forEach((button) => {
      const active = button.dataset.tab === state.tab;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-current", active ? "page" : "false");
    });
  }

  function switchTab(tab, { toast = "" } = {}) {
    if (!["today", "circle", "life", "map", "me"].includes(tab)) return;
    state.tab = tab;
    togglePage();
    els.scroll.scrollTop = 0;
    if (toast) showToast(toast, "🧭");
  }

  function sectionHeading(title, subtitle, action = "") {
    return `<div class="section-heading">
      <div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ""}</div>
      ${action}
    </div>`;
  }

  /* ---------- shared cards ---------- */

  function zodiacCard(compact = false) {
    const z = currentZodiac();
    if (!z) {
      return `<article class="zodiac-card zodiac-card--empty">
        <span class="zodiac-card__art zodiac-card__art--empty">🎂</span>
        <div class="zodiac-card__copy"><span class="page-kicker">BIRTH NAIWA</span><h3>还没有本命生肖奶蛙</h3><p>填上生日，奶蛙会换上你的生肖形态。</p><button class="text-link" type="button" data-action="edit-profile">去填生日</button></div>
      </article>`;
    }
    return `<article class="zodiac-card ${compact ? "zodiac-card--compact" : ""}">
      <span class="zodiac-card__art" style="background:${z.id === "rooster" ? "#fff0b8" : "var(--butter)"}">${z.image ? `<img src="${z.image}" alt="${escapeHtml(z.chen)}生肖奶蛙" loading="lazy">` : "🐸"}</span>
      <div class="zodiac-card__copy">
        <span class="page-kicker">BIRTH NAIWA · 本命生肖</span>
        <h3>${escapeHtml(z.name)} · ${escapeHtml(z.chen)}</h3>
        <p>${escapeHtml(z.trait || "")}</p>
        <span class="zodiac-card__birth">${escapeHtml(profile().user.birthday || "")} · 每次登录都被奶蛙记住</span>
      </div>
      <span class="zodiac-card__stamp">${escapeHtml(z.chen.slice(-1))}</span>
    </article>`;
  }

  function petCompact() {
    const pet = profile().pet;
    return `<button class="pet-mini-card" type="button" data-action="go-life-pet">
      <span class="pet-mini-card__art"><img src="${pet.stage.image}" alt="${escapeHtml(pet.name)} ${escapeHtml(pet.stage.name)}" loading="lazy"></span>
      <span class="pet-mini-card__copy">
        <span class="page-kicker">MY BEETLE</span>
        <strong>${escapeHtml(pet.name)} · ${escapeHtml(pet.stage.name)}</strong>
        <span class="pet-mini-card__bar"><i style="--pet-progress:${pet.stageProgress}%"></i></span>
        <small>成长值 ${pet.exp} · 💩币 ${pet.points} · 今日已赚 ${pet.dailyEarned}</small>
      </span>
      <span class="pet-mini-card__arrow">${icon("chevron-right")}</span>
    </button>`;
  }

  function taskRows() {
    return profile().tasks.map((task) => {
      const pct = Math.min(100, task.progress / task.target * 100);
      let action;
      if (task.claimed) action = `<button class="task-action is-done" type="button" disabled>已领取</button>`;
      else if (task.canClaim) action = `<button class="task-action" type="button" data-action="claim-task" data-id="${task.id}">领 +${task.reward}</button>`;
      else action = `<button class="task-action" type="button" data-action="task-action" data-id="${task.id}" data-target="${task.action}">去完成</button>`;
      return `<div class="task-row">
        <span class="task-icon" aria-hidden="true">${task.icon}</span>
        <div class="task-copy"><strong>${escapeHtml(task.title)}</strong><span>${escapeHtml(task.desc)}</span>
          <div class="task-progress"><span><i style="--task-progress:${pct}%"></i></span><b>${task.progress}/${task.target} ${escapeHtml(task.unit)}</b></div>
        </div>
        <span class="task-reward">+${task.reward}💩</span>${action}
      </div>`;
    }).join("");
  }

  function reviewCard(review) {
    return `<article class="review-card">
      <div class="review-head">
        <div class="review-place"><span class="review-place__icon">${icon("toilet")}</span>
          <div><h3>${escapeHtml(review.toilet)}</h3><p>${escapeHtml(review.area)} <span></span> ${escapeHtml(review.distance)}</p></div>
        </div>
        <div class="review-rating">${poopRating(review.rating)}<small>${Number(review.rating).toFixed(1)} / 5.0</small></div>
      </div>
      <div class="review-tags">${review.tags.map((tag, i) => `<span class="review-tag ${i === 0 ? "is-hot" : ""}">${escapeHtml(tag)}</span>`).join("")}</div>
      <p class="review-text">${escapeHtml(review.text)}</p>
      ${review.img ? `<div class="review-photo"><img src="${review.img}" alt="${escapeHtml(review.caption || "评价配图")}" loading="lazy" style="object-position:${review.imgPosition || "center"}"><span class="review-photo__caption">${escapeHtml(review.caption || "奶蛙实拍")}</span></div>` : ""}
      <div class="review-foot"><span class="review-date">${escapeHtml(review.date)} · 来自奶蛙客户端</span>
        <div class="review-actions">
          <button class="review-like ${review.liked ? "is-liked" : ""}" type="button" data-action="like-review" data-id="${review.id}" aria-label="${review.liked ? "取消点赞" : "点赞"}">${icon("heart")} <span>${formatNumber(review.likes)}</span></button>
          <button class="review-more" type="button" data-action="review-detail" data-id="${review.id}">详情 ${icon("chevron-right")}</button>
        </div>
      </div>
    </article>`;
  }

  function filteredReviews() {
    const filter = state.reviewFilter;
    if (filter === "全部") return profile().reviews;
    return profile().reviews.filter((review) => review.tags.includes(filter));
  }

  function skinRow() {
    const level = profile().level.level;
    const current = profile().user.avatarId;
    return DATA.avatars.map((avatar) => {
      const unlocked = level >= avatar.level;
      const selected = avatar.id === current;
      return `<button class="skin-card ${selected ? "is-selected" : ""} ${unlocked ? "" : "is-locked"}" type="button" data-action="select-avatar" data-id="${avatar.id}" aria-label="${escapeHtml(avatar.name)}${unlocked ? "" : `，需要 Lv.${avatar.level}`}">
        <span class="skin-card__image"><img src="${avatar.img}" class="${avatar.cutout ? "" : "is-photo"}" alt="" loading="lazy">${unlocked ? "" : `<span class="skin-card__lock">${icon("lock")}<span>Lv.${avatar.level}</span></span>`}</span>
        <span class="skin-card__name">${escapeHtml(avatar.name)}</span><span class="skin-card__meta">${avatar.rarity}</span>
      </button>`;
    }).join("");
  }

  function badgeWall() {
    return profile().badges.map((badge) => `<button class="badge-card ${badge.unlocked ? "is-unlocked" : "is-locked"}" type="button" data-action="badge-detail" data-id="${badge.id}" aria-label="${escapeHtml(badge.name)}">
      <span class="badge-medal" style="--badge-bg:${badge.bg}" aria-hidden="true">${badge.icon}</span>
      <span class="badge-card__name">${escapeHtml(badge.name)}</span>
      <span class="badge-card__state">${badge.unlocked ? "已解锁" : `${badge.progress}/${badge.target}`}</span>
    </button>`).join("");
  }

  /* ---------- TODAY ---------- */

  function renderTodayPage() {
    const p = profile();
    const toilet = p.closestToilet;
    const urgency = urgencyLabel(state.urgency);
    const tips = DATA.mood.homeTips;
    return `
      <header class="home-head">
        <div>
          <button class="campus-chip" type="button" data-action="location-picker">${icon("location")} 当前定位 · ${escapeHtml(currentLocation().short)}</button>
          <h1>${greeting()}，<em>${escapeHtml(p.user.name)}</em></h1>
          <p>今天也把生理需求安排得明明白白。</p>
        </div>
        <button class="home-avatar" type="button" data-tablink="me" aria-label="打开我的主页">${getAvatarMarkup(avatarFor(p.user.avatarId))}</button>
      </header>

      <section class="nearest-card">
        <div class="nearest-card__top"><span class="page-kicker">NEAREST SAFE TOILET</span><span class="open-badge">${toilet.open24h ? "24H" : "营业中"} · ${escapeHtml(toilet.openHours)}</span></div>
        <div class="nearest-card__main">
          <div>
            <h2>${escapeHtml(toilet.name)}</h2>
            <p>${escapeHtml(toilet.area)}</p>
            <div class="nearest-card__stats"><span><strong>${toilet.distance}</strong>m</span><span>步行 ${Math.max(1, Math.ceil(toilet.distance / 70))} 分钟</span><span>${toilet.stalls} 个坑位</span></div>
          </div>
          <div class="nearest-card__distance"><strong>${toilet.distance}</strong><span>米</span></div>
        </div>
        <div class="nearest-card__tags">
          ${toilet.hasPaper ? `<span class="fact fact--paper">${icon("paper")} 有纸</span>` : `<span class="fact fact--warn">无纸预警</span>`}
          ${toilet.accessible ? `<span class="fact">${icon("user")} 无障碍</span>` : ""}
          ${toilet.open24h ? `<span class="fact">${icon("clock")} 24h</span>` : ""}
          ${toilet.babyRoom ? `<span class="fact">母婴室</span>` : ""}
        </div>
        ${(() => {
          const bond = bondFor(toilet.id);
          if (!bond) return `<div class="nearest-bond nearest-bond--empty">你还没有和这个坑位混熟。打一次卡，开始积累坑位亲密度。</div>`;
          return `<div class="nearest-bond"><span>你与这里 <strong>Lv.${bond.level} ${escapeHtml(bond.title)}</strong></span><span>${bond.checkins} 次 · 连续 ${bond.streak} 天 · ${bond.todayChecked ? "今日已打卡" : "今日待打卡"}</span></div>`;
        })()}
        <div class="nearest-card__report">${icon("sparkle")} ${escapeHtml(toilet.report || "暂无最新情报")}</div>
        <div class="nearest-card__actions">
          <button class="primary-button" type="button" data-action="navigate" data-id="${toilet.id}">${icon("navigation")} 带我去</button>
          <button class="ghost-button" type="button" data-tablink="map">看全校地图</button>
        </div>
      </section>

      <section class="urgency-card">
        <div class="urgency-card__head"><div><span class="page-kicker">BODY SIGNAL</span><h2>现在，有多急？</h2></div><span class="urgency-card__emoji">${urgency.emoji}</span></div>
        <input id="urgencyRange" type="range" min="0" max="100" step="5" value="${state.urgency}" aria-label="便意紧急程度">
        <div class="urgency-card__labels"><span>岁月静好</span><strong id="urgencyLabel">${urgency.label}</strong><span>十万火急</span></div>
        <p id="urgencyNote">${escapeHtml(urgency.note)}。奶蛙会优先推荐 ${escapeHtml(toilet.landmark)} 的 ${escapeHtml(toilet.name)}。</p>
      </section>

      <div class="today-duo">
        ${zodiacCard(true)}
        ${petCompact()}
      </div>

      <section class="section">
        ${sectionHeading("南大家园 · 校园服务", "与校园生活相关的快捷入口", `<span class="count-stamp">6 项</span>`)}
        <div class="service-grid">
          ${p.services.map((service, index) => `<button class="service-card" type="button" data-action="service" data-index="${index}" data-tone="${escapeHtml(service.tone || "cream")}">
            <span class="service-card__icon">${service.icon}</span><strong>${escapeHtml(service.title)}</strong><span>${escapeHtml(service.desc)}</span>${service.badge ? `<b>${escapeHtml(service.badge)}</b>` : ""}
          </button>`).join("")}
        </div>
      </section>

      <div data-module-slot="home-extra"></div>

      <section class="section">
        ${sectionHeading("今日任务", "做完可以领头衔分，攒便便币喂壳壳。", `<span class="count-stamp">${p.tasks.filter((t) => t.claimed).length}/4 已领</span>`)}
        <div class="task-card">${taskRows()}</div>
      </section>

      <section class="section">
        ${sectionHeading("厕友实时情报", "来自前湖校区的匿名上报", `<button class="section-link" type="button" data-action="notifications">全部 ${icon("chevron-right")}</button>`)}
        <div class="intel-list">
          ${p.notices.map((notice) => `<div class="intel-row"><span class="intel-row__icon">${notice.icon}</span><div><strong>${escapeHtml(notice.title)}</strong><p>${escapeHtml(notice.text)}</p></div><span class="intel-row__time">${escapeHtml(notice.time)}</span></div>`).join("")}
        </div>
      </section>

      <section class="section">
        ${sectionHeading("校园厕所热榜", "由前湖厕友用双脚投票", `<button class="section-link" type="button" data-tablink="map">去地图 ${icon("chevron-right")}</button>`)}
        <div class="ranking-card">
          ${p.toilets.slice().sort((a, b) => b.rating - a.rating).slice(0, 3).map((item, i) => `<button class="ranking-row" type="button" data-action="select-toilet" data-id="${item.id}">
            <span class="ranking-num">${pad(i + 1)}</span><span class="nearby-icon">🚽</span>
            <span class="ranking-info"><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.landmark)} · ${item.stalls} 个坑位 · ${escapeHtml(item.openHours)}</span></span>
            <span class="ranking-score">${item.rating.toFixed(1)} 💩</span>
          </button>`).join("")}
        </div>
      </section>

      <section class="section meme-section">
        ${sectionHeading("今日奶蛙表情包", "用户提供的 AI 奶蛙原图，已进行透明化与排版适配", `<span class="count-stamp">滑动看看</span>`)}
        <div class="meme-strip">
          <article class="meme-tile"><img src="assets/images/frog-umbrella.webp" alt="打伞的奶蛙" loading="lazy"><p>雨天也要体面。</p></article>
          <article class="meme-tile"><img src="assets/images/frog-sit.webp" alt="坐在窗边的奶蛙" loading="lazy"><p>等坑位时的我。</p></article>
          <article class="meme-tile"><img src="assets/images/frog-car.webp" alt="车里的奶蛙" loading="lazy"><p>来不及了，去下一个。</p></article>
          <article class="meme-tile"><img src="assets/images/frog-sideeye.webp" alt="侧眼的奶蛙" loading="lazy"><p>听到隔壁没冲水。</p></article>
          <article class="meme-tile"><img src="assets/images/frog-raft.webp" alt="木筏上的奶蛙" loading="lazy"><p>厕友团建。</p></article>
        </div>
      </section>

      <section class="home-tip-card">
        <span class="home-tip-card__icon">💡</span>
        <div><strong>前湖生存提示</strong><p>${escapeHtml(tips[Math.floor(Math.random() * tips.length)])}</p></div>
        <button type="button" data-action="refresh-tip" aria-label="换一条">${icon("refresh")}</button>
      </section>
      <section class="home-quote">“${escapeHtml(DATA.mood.litter[state.urgency % DATA.mood.litter.length])}”<span>—— NAIWA LAB</span></section>
    `;
  }

  /* ---------- PROFILE ---------- */

  function nextIntimacyHint(level) {
    if (!level.next) return "已经封顶，奶蛙守护者。现在轮到你守护别人的坑位。";
    if (level.remaining <= 30) return `再打卡 1 次（+30），就能升到 Lv.${level.next.level}「${level.next.title}」。`;
    if (level.remaining <= 50) return `再写 1 条高质量评价（+50），就能升到 Lv.${level.next.level}「${level.next.title}」。`;
    if (level.remaining <= 110) return `再做 2 个今日任务，就能升到 Lv.${level.next.level}「${level.next.title}」。`;
    return `还差 ${formatNumber(level.remaining)} 头衔分；打卡、评价和今日任务都能涨。`;
  }

  function bondSection() {
    const bonds = profile().toiletBonds.slice(0, 3);
    if (!bonds.length) {
      return `<section class="section bond-section">
        ${sectionHeading("坑位亲密度", "亲密度不是对所有人，是对某个具体的坑。", `<span class="count-stamp">0 个</span>`)}
        <div class="bond-empty"><span>🚽</span><div><strong>还没有常去的坑位</strong><p>在同一个厕所坚持打卡，会积累专属亲密度和便便币，用来养壳壳。</p></div><button class="mini-ghost-button" type="button" data-tablink="map">去地图</button></div>
      </section>`;
    }
    return `<section class="section bond-section">
      ${sectionHeading("坑位亲密度", "对同一个厕所的坚持，会变成壳壳的养成物资。", `<span class="count-stamp">${profile().toiletBonds.length} 个</span>`)}
      <div class="bond-list">
        ${bonds.map((bond) => `<button class="bond-row" type="button" data-action="select-toilet" data-id="${bond.toiletId}">
          <span class="bond-row__icon">🚽</span>
          <span class="bond-row__copy"><strong>${escapeHtml(bond.name)}</strong><span>Lv.${bond.level} ${escapeHtml(bond.title)} · ${bond.checkins} 次 · 连续 ${bond.streak} 天</span><i><b style="--bond-progress:${bond.progress}%"></b></i></span>
          <span class="bond-row__value">${bond.intimacy}<small>/ ${bond.nextThreshold || "MAX"}</small></span>
        </button>`).join("")}
      </div>
    </section>`;
  }

  function renderProfilePage() {
    const p = profile();
    const level = p.level;
    const user = p.user;
    const nextText = level.next
      ? `距离 Lv.${level.next.level}「${level.next.title}」还差 ${formatNumber(level.remaining)} 头衔分`
      : "已经封顶，奶蛙守护者。";
    const unlockedAvatars = DATA.avatars.filter((a) => a.level <= level.level).length;
    const unlockedBadges = p.badges.filter((b) => b.unlocked).length;
    const reviews = filteredReviews();
    const latest = p.reviews[0];
    return `
      <div class="profile-cover">
        <img src="assets/images/hero-paint.webp" alt="古典油画奶蛙">
        <span class="cover-grain"></span>
        <div class="cover-top">
          <span class="cover-chip">NCU · QIANHU / PROFILE 002</span>
          <span class="cover-date">${todayCN().monthDay} ${todayCN().weekday}</span>
        </div>
        <div class="cover-quote">“我在前湖，<br>思考下一个坑位。”</div>
        <span class="cover-stamp">奶蛙<br>认证</span>
      </div>
      <div class="profile-body">
        <article class="identity-card">
          <div class="avatar-wrap">
            <span class="avatar-halo"></span>
            <div class="avatar-frame" data-action="personal-info" title="打开个人信息">${getAvatarMarkup(avatarFor(p.user.avatarId))}</div>
            <span class="level-chip">Lv.${level.level}</span><span class="online-dot" title="在线，且正在憋着"></span>
          </div>
          <div class="identity-main">
            <div class="identity-name-row"><h1>${escapeHtml(user.name)}</h1><span class="verified-dot">${icon("check")}</span></div>
            <div class="identity-handle">@${escapeHtml(user.handle)} <span></span> ${escapeHtml(p.campus.short)} · 在线憋着</div>
            <button class="title-pill" type="button" data-action="levels">Lv.${level.level} ${escapeHtml(level.title)} ${icon("chevron-right")}</button>
            <p class="identity-signature">${escapeHtml(user.signature)}</p>
          </div>
          <button class="profile-edit" type="button" data-action="personal-info" aria-label="个人信息">${icon("edit")}</button>
        </article>

        <div class="personal-grid">
          <button class="personal-cell" type="button" data-action="history"><span class="personal-cell__icon">${icon("clock")}</span><span><strong>历史记录</strong><small>${p.reviews.length} 条寻厕足迹</small></span>${icon("chevron-right")}</button>
          <button class="personal-cell" type="button" data-action="favorites"><span class="personal-cell__icon">${icon("heart")}</span><span><strong>我的收藏</strong><small>${favoriteToilets().length} 个坑位</small></span>${icon("chevron-right")}</button>
          <button class="personal-cell" type="button" data-action="following"><span class="personal-cell__icon">${icon("trophy")}</span><span><strong>关注排行</strong><small>本周第 ${communityRank()} 名</small></span>${icon("chevron-right")}</button>
          <button class="personal-cell" type="button" data-action="my-frogs"><span class="personal-cell__icon">${icon("star")}</span><span><strong>我的奶蛙</strong><small>${DATA.avatars.filter((a) => a.level <= level.level).length} 个形象</small></span>${icon("chevron-right")}</button>
        </div>

        <section class="profile-intimacy">
          <article class="intimacy-card">
            <div class="intimacy-top">
              <div><span class="intimacy-label">TITLE XP · 头衔积分</span><div class="intimacy-value"><strong>${formatNumber(user.intimacy)}</strong><span>/ ${level.next ? formatNumber(level.next.threshold) : "MAX"}</span></div></div>
              <div class="intimacy-next"><span>下一站</span><strong>${level.next ? `Lv.${level.next.level} ${level.next.title}` : "封顶"}</strong></div>
            </div>
            <div class="intimacy-bar" style="--progress:${Math.min(100, level.progress).toFixed(1)}%"><span class="intimacy-bar__fill"></span><span class="intimacy-bar__marker">💩</span></div>
            <div class="intimacy-scale"><span>Lv.${level.level}</span><strong>${nextText}</strong><span>${level.next ? `Lv.${level.next.level}` : "MAX"}</span></div>
            <div class="intimacy-foot"><p>${nextIntimacyHint(level)}</p><button class="mini-ghost-button" type="button" data-action="levels">头衔路线 ${icon("chevron-right")}</button></div>
          </article>
        </section>

        ${zodiacCard(false)}
        ${bondSection()}

        <div class="stat-grid">
          <button class="stat-card" type="button" data-action="stat-detail" data-stat="checkins"><span class="stat-card__icon">🚽</span><span class="stat-card__trend">${user.stats.checkins ? "+3 本周" : "新手上路"}</span><strong>${formatNumber(user.stats.checkins)}<i>次</i></strong><span>打卡厕所数</span></button>
          <button class="stat-card" type="button" data-action="stat-detail" data-stat="likes"><span class="stat-card__icon">❤️</span><span class="stat-card__trend">${user.stats.likes ? "TOP 8%" : "等待点赞"}</span><strong>${formatNumber(user.stats.likes)}<i>赞</i></strong><span>累计获赞数</span></button>
          <button class="stat-card" type="button" data-action="stat-detail" data-stat="reviews"><span class="stat-card__icon">✍️</span><span class="stat-card__trend">${user.stats.reviews >= 5 ? "有用 5" : "刚起步"}</span><strong>${formatNumber(user.stats.reviews)}<i>条</i></strong><span>贡献评价</span></button>
        </div>

        <div data-module-slot="profile-extra"></div>

        <div class="quick-grid">
          <button class="quick-action" type="button" data-action="checkin"><span class="quick-action__icon">🚽</span><span>立即打卡</span></button>
          <button class="quick-action" type="button" data-action="paper-sos"><span class="quick-action__icon">🧻</span><span>紧急求纸</span></button>
          <button class="quick-action" type="button" data-action="go-map"><span class="quick-action__icon">🧭</span><span>开厕导航</span></button>
          <button class="quick-action" type="button" data-action="invite"><span class="quick-action__icon">📣</span><span>邀请厕友</span></button>
        </div>

        <section class="profile-pet">
          ${sectionHeading("我的屎壳郎", "去坑位打卡攒便便币，再回来喂它", `<button class="section-link" type="button" data-action="go-life-pet">去照顾 ${icon("chevron-right")}</button>`)}
          ${petCompact()}
        </section>

        <section class="section">
          ${sectionHeading(`我的形象 <span class="count-stamp">${unlockedAvatars}/${DATA.avatars.length}</span>`, "头衔积分越高，皮囊越离谱。", `<button class="section-link" type="button" data-tablink="life">图鉴 ${icon("chevron-right")}</button>`)}
          <div class="skin-row">${skinRow()}</div>
        </section>

        <section class="section">
          ${sectionHeading(`抽象勋章墙 <span class="count-stamp">${unlockedBadges}/${p.badges.length}</span>`, "每一枚都是一段有味道的历史。", `<button class="section-link" type="button" data-tablink="life">查看图鉴 ${icon("chevron-right")}</button>`)}
          <div class="badge-wall">${badgeWall()}</div>
        </section>

        <section class="section">
          ${sectionHeading("我的寻厕足迹", `最近 ${p.reviews.length} 条 · 共 ${user.stats.reviews} 条`, `<button class="section-link" type="button" data-action="checkin">写评价 ${icon("edit")}</button>`)}
          <div class="review-filter">${["全部", "有纸", "干净", "风水宝地", "适合摸鱼"].map((filter) => `<button class="filter-chip ${state.reviewFilter === filter ? "is-active" : ""}" type="button" data-action="filter-reviews" data-filter="${filter}">${filter}</button>`).join("")}</div>
          <div class="review-list">${reviews.length ? reviews.map(reviewCard).join("") : `<div class="review-empty">这里还空空如也。<br>去完成一次打卡，让奶蛙记住第一个坑位。</div>`}</div>
        </section>

        <section class="footprint-card">
          <div class="footprint-copy"><span class="page-kicker">FOOTPRINT / 前湖足迹</span><h3>${latest ? `你曾在『${escapeHtml(latest.toilet)}』<br>留下过寻厕足迹。` : "你还没有在前湖留下足迹。"}</h3><p>${latest ? `${escapeHtml(latest.date)} · ${escapeHtml(latest.area)}` : "下一个坑位，等你打卡。"}</p><button class="footprint-link" type="button" data-tablink="map">查看足迹地图 ${icon("arrow-up-right")}</button></div>
          <div class="mini-map"><span class="mini-map__route"></span><span class="mini-map__pin"><span>💩</span></span></div>
        </section>

        <footer class="profile-endnote"><strong>奶蛙寻厕 ${DATA.app.version}</strong> · 南昌大学前湖校区<br>Go API ${p.meta.version} · 数据由服务端保存<br>“本产品不含真实厕所，但包含真实便意。”</footer>
      </div>`;
  }

  /* ---------- CIRCLE ---------- */

  function renderCirclePage() {
    const p = profile();
    return `
      <section class="circle-hero">
        <div class="circle-hero__content"><span class="page-kicker">CIRCLE · 前湖厕友</span><h1>厕所文学圈</h1><p>讨论坑位、纸品、隔音，以及人生里那些“急”。</p><span class="circle-hero__tag">本周话题 #憋不住文学#</span></div>
        <img class="circle-hero__frog" src="assets/images/mascot-think.webp" alt="" aria-hidden="true">
      </section>
      <div class="composer"><span class="composer__avatar">${getAvatarMarkup(avatarFor(p.user.avatarId))}</span><button type="button" data-action="compose">分享一条有味道的动态…</button><button class="composer__send" type="button" data-action="compose" aria-label="发动态">${icon("plus")}</button></div>
      <div class="challenge-banner"><strong># 本周抽象命题 #</strong><p>“如果坑位有 MBTI，你遇到的是 I 人还是 E 人？”<br>优质投稿会被奶蛙做成表情包。</p><span>?</span></div>
      <div class="post-list">${p.posts.map(postCard).join("")}</div>
      <section class="section sticker-section">
        ${sectionHeading("新奶蛙图鉴", "从你提供的奶蛙 AI 原图中新增的编辑素材", `<span class="count-stamp">5 张</span>`)}
        <div class="sticker-row">
          <figure><img src="assets/images/mascot-dress.webp" alt="穿裙子的奶蛙" loading="lazy"><figcaption>奶蛙礼服限定</figcaption></figure>
          <figure><img src="assets/images/frog-umbrella.webp" alt="打伞的奶蛙" loading="lazy"><figcaption>前湖雨天</figcaption></figure>
          <figure><img src="assets/images/frog-sit.webp" alt="窗边奶蛙" loading="lazy"><figcaption>等坑位限定</figcaption></figure>
          <figure><img src="assets/images/frog-car.webp" alt="车里奶蛙" loading="lazy"><figcaption>赶场限定</figcaption></figure>
        </div>
      </section>
      <div class="challenge-banner challenge-banner--footer"><strong>奶蛙礼貌提醒</strong><p>发帖可以抽象，坐标尽量真实。别让来找纸的人跑空。</p><span>🧻</span></div>`;
  }

  function postCard(post) {
    return `<article class="post-card">
      <div class="post-head"><span class="post-avatar" style="background:${post.avatarBg || "#ffe08c"}" aria-hidden="true">${post.avatarEmoji || "🐸"}</span><div class="post-user"><strong>${escapeHtml(post.user)} <span class="post-badge">· ${escapeHtml(post.badge)}</span></strong><span>${escapeHtml(post.time)} · 来自奶蛙客户端</span></div><button class="post-more" type="button" data-action="post-menu" aria-label="更多">···</button></div>
      <p class="post-text">${formatPostText(post.text)}</p>
      ${post.img ? `<div class="post-media"><img src="${post.img}" alt="${escapeHtml(post.imgCaption || "动态配图")}" loading="lazy" style="object-position:${post.imgPosition || "center"}"><span class="post-media__label">${escapeHtml(post.imgCaption || "奶蛙现场")}</span></div>` : ""}
      <div class="post-actions">
        <button class="post-action ${post.liked ? "is-liked" : ""}" type="button" data-action="like-post" data-id="${post.id}">${icon("heart")} <span>${formatNumber(post.likes)}</span></button>
        <button class="post-action" type="button" data-action="post-comment" data-id="${post.id}">${icon("comment")} <span>${formatNumber(post.comments)}</span></button>
        <button class="post-action" type="button" data-action="share-post" data-id="${post.id}">${icon("share")} <span>分享</span></button>
        <span class="post-action post-action--end">#厕所文学</span>
      </div>
    </article>`;
  }

  function formatPostText(text) {
    return escapeHtml(text).replace(/#([^#\s]+)/g, '<span class="hash">#$1</span>');
  }

  /* ---------- LIFE ---------- */

  function renderLifePage() {
    const p = profile();
    const pet = p.pet;
    const z = currentZodiac();
    const unlocked = DATA.avatars.filter((a) => a.level <= p.level.level).length;
    return `
      <section class="life-head"><span class="page-kicker">LIFE · 坑位与壳壳</span><h1>把某个坑，<br>养成一只壳壳。</h1><p>坚持在同一个厕所打卡，积累坑位亲密度和便便币。用便便币去小卖部兑换奶屎球、逗虫棒、泡泡刷，再回来照顾壳壳。</p></section>

      <section class="pet-hero">
        <div class="pet-hero__top"><span class="pet-stage-pill">${escapeHtml(pet.stage.name)} · STAGE ${pet.stage.stage}</span><span class="pet-top-actions"><button class="text-link" type="button" data-action="rename-pet">改名</button><button class="text-link" type="button" data-action="pet-shop">小卖部</button></span></div>
        <div class="pet-hero__main">
          <span class="pet-hero__art"><img src="${pet.stage.image}" alt="${escapeHtml(pet.name)} ${escapeHtml(pet.stage.name)}" loading="lazy"></span>
          <div class="pet-hero__copy"><span class="page-kicker">MY BEETLE · 推粪小队长</span><h2>${escapeHtml(pet.name)}</h2><p>${escapeHtml(pet.stage.subtitle)}</p><div class="pet-exp"><span><i style="--pet-progress:${pet.stageProgress}%"></i></span><b>${pet.stageProgress}%</b></div><small>成长值 ${pet.exp} ${pet.stage.next ? `· 下一阶段 ${pet.stage.next}` : "· 已封顶"}</small></div>
        </div>
        <div class="pet-wallet"><span>💩币 <strong>${pet.points}</strong></span><span>今日坑位收获 <b>+${pet.dailyEarned}</b></span><button type="button" data-action="pet-shop">壳壳小卖部 ${icon("chevron-right")}</button></div>
        <div class="pet-bars">
          ${[["饥饿", pet.hunger, "hunger"], ["心情", pet.mood, "mood"], ["清洁", pet.clean, "clean"]].map(([label, value, key]) => `<div class="pet-bar"><span>${label}</span><i class="${key}"><b style="--pet-bar:${value}%"></b></i><strong>${value}</strong></div>`).join("")}
        </div>
        <div class="pet-care-row">
          ${DATA.careActions.map((action) => {
            const stock = petStock(action.item);
            return `<button class="pet-care ${stock ? "" : "is-out"}" type="button" data-action="pet-care" data-care="${action.id}" style="--care-color:${action.color}"><span>${action.icon}<b class="pet-care__stock">×${stock}</b></span><strong>${action.label}</strong><small>${stock ? action.desc : "缺货 · 去小卖部兑换"}</small></button>`;
          }).join("")}
        </div>
        <p class="pet-care-note">照顾会消耗背包里的物品。每个坑位每天只结算一次亲密度和便便币，重复打卡不会重复刷。<br>坑位亲密度越高、连续天数越长，一次能拿到的便便币越多（1–3 枚）。</p>
      </section>

      ${bondSection()}

      <section class="section">
        ${sectionHeading("壳壳成长图鉴", "五个阶段，从蛋到雷霆壳王。", `<span class="count-stamp">${pet.stage.stage}/5</span>`)}
        <div class="pet-stage-row">
          ${DATA.petStages.map((stage) => `<button class="pet-stage-card ${pet.stage.stage === stage.stage ? "is-current" : ""}" type="button" data-action="pet-stage" data-stage="${stage.stage}"><span><img src="${stage.image}" alt="${escapeHtml(stage.name)}" loading="lazy"></span><strong>${escapeHtml(stage.name)}</strong><small>${stage.threshold}+</small></button>`).join("")}
        </div>
      </section>

      <section class="section">
        ${sectionHeading("十二生肖奶蛙", z ? `你的本命：${escapeHtml(z.chen)}` : "填生日唤醒本命", `<span class="count-stamp">12 只</span>`)}
        <div class="zodiac-grid">
          ${DATA.zodiacs.map((item) => `<button class="zodiac-tile ${z && z.id === item.id ? "is-current" : ""}" type="button" data-action="zodiac-detail" data-id="${item.id}"><span><img src="${item.image}" alt="${escapeHtml(item.chen)}生肖奶蛙" loading="lazy"></span><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.chen)}</small>${z && z.id === item.id ? "<b>本命</b>" : ""}</button>`).join("")}
        </div>
      </section>

      <section class="section">
        ${sectionHeading(`我的形象 <span class="count-stamp">${unlocked}/${DATA.avatars.length}</span>`, "达到头衔自动解锁，点击可设为头像。", `<span class="section-link">Lv.${p.level.level}</span>`)}
        <div class="collection-grid">
          ${DATA.avatars.map((avatar) => {
            const isUnlocked = p.level.level >= avatar.level;
            const active = p.user.avatarId === avatar.id;
            return `<button class="collect-card ${isUnlocked ? "" : "is-locked"} ${active ? "is-active" : ""}" type="button" data-action="avatar-detail" data-id="${avatar.id}"><span class="collect-card__media"><span class="collect-card__rarity">${avatar.rarity}</span><span class="collect-card__level">Lv.${avatar.level}</span><img src="${avatar.img}" class="${avatar.cutout ? "" : "is-photo"}" alt="" loading="lazy">${isUnlocked ? "" : `<span class="collect-card__lock">${icon("lock")}<span>需要 Lv.${avatar.level}</span></span>`}</span><span class="collect-card__body"><h3>${escapeHtml(avatar.name)}</h3><p>${escapeHtml(avatar.quote)}</p></span></button>`;
          }).join("")}
        </div>
      </section>

      <section class="section">
        ${sectionHeading("头衔补给站", "达到对应头衔即可领取，不扣头衔积分。", `<span class="count-stamp">${p.rewards.filter((r) => r.claimed).length}/3 已领</span>`)}
        <div class="reward-list">${p.rewards.map((reward) => `<div class="reward-row"><span class="reward-thumb">${reward.icon}</span><span class="reward-copy"><strong>${escapeHtml(reward.title)}</strong><span>${escapeHtml(reward.desc)}</span></span><button class="reward-status ${reward.ready ? "is-ready" : ""}" type="button" data-action="reward" data-id="${reward.id}" ${reward.claimed ? "disabled" : ""}>${reward.claimed ? "已领取" : reward.ready ? "领取" : `Lv.${reward.requiredLevel}`}</button></div>`).join("")}</div>
      </section>

      <section class="section">
        ${sectionHeading("头衔路线", "从初来乍到到奶蛙守护者，一共七站。", `<button class="section-link" type="button" data-action="levels">全部 ${icon("chevron-right")}</button>`)}
        <div class="reward-list">${DATA.levels.slice(Math.max(0, p.level.level - 2), Math.min(DATA.levels.length, p.level.level + 2)).map((item) => `<div class="reward-row"><span class="reward-thumb">${item.icon}</span><span class="reward-copy"><strong>Lv.${item.level} ${escapeHtml(item.title)}</strong><span>${escapeHtml(item.perk)}</span></span><span class="reward-status ${item.level === p.level.level ? "is-ready" : ""}">${item.level < p.level.level ? "已达成" : item.level === p.level.level ? "当前" : `差 ${formatNumber(item.threshold - p.user.intimacy)}`}</span></div>`).join("")}</div>
      </section>`;
  }

  /* ---------- MAP ---------- */

  function toiletMatches(toilet, query, filter) {
    const q = query.trim().toLowerCase();
    const matchesQuery = !q || [toilet.name, toilet.landmark, toilet.area, toilet.building, toilet.tags.join(" ")].join(" ").toLowerCase().includes(q);
    if (!matchesQuery) return false;
    if (filter === "全部") return true;
    if (filter === "有纸") return toilet.hasPaper;
    if (filter === "无障碍") return toilet.accessible;
    if (filter === "24h") return toilet.open24h;
    if (filter === "坑位多") return toilet.stalls >= 12;
    if (filter === "母婴室") return toilet.babyRoom;
    if (filter === "夜间开放") return toilet.open24h || toilet.tags.includes("夜间开放");
    if (filter === "安静") return toilet.tags.includes("安静");
    return toilet.tags.includes(filter);
  }

  function visibleToilets() {
    return profile().toilets.filter((toilet) => toiletMatches(toilet, state.mapQuery, state.mapFilter));
  }

  function renderMapPage() {
    const p = profile();
    const selected = selectedToilet();
    const selectedBond = bondFor(selected.id);
    const toilets = p.toilets;
    const visible = visibleToilets();
    return `
      <div class="map-page-head"><span class="page-kicker">MAP · 前湖有坑</span><h1>最近的坑，<br>不一定是最好的。</h1><p>已接入南昌大学前湖校区地标示例数据；真实开放时间与无障碍情况请以现场为准。</p></div>
      <div class="map-location"><span class="map-location__pin">${icon("location")}</span><div><small>当前定位 · 演示数据</small><strong>${escapeHtml(currentLocation().label)}</strong></div><button type="button" data-action="location-picker">手动定位</button></div>
      <div class="map-search">${icon("search")}<input id="mapSearch" type="search" value="${escapeHtml(state.mapQuery)}" placeholder="搜主教学楼 / 图书馆 / 有纸…" aria-label="搜索厕所"><button class="map-search__filter" type="button" data-action="map-filter-cycle" aria-label="切换筛选">${icon("filter")}</button></div>
      <div class="map-filter-row">${["全部", "有纸", "无障碍", "24h", "坑位多", "母婴室", "夜间开放"].map((filter) => `<button class="filter-chip ${state.mapFilter === filter ? "is-active" : ""}" type="button" data-action="map-filter" data-filter="${filter}">${filter}</button>`).join("")}</div>
      <div class="map-summary"><span>${toilets.length} 个示例点位</span><span>有纸 ${toilets.filter((t) => t.hasPaper).length}</span><span>无障碍 ${toilets.filter((t) => t.accessible).length}</span><span>24h ${toilets.filter((t) => t.open24h).length}</span></div>
      <div class="map-canvas" aria-label="前湖校区厕所分布示意图">
        <span class="map-label map-label--one">学府大道</span><span class="map-label map-label--two">图书馆</span><span class="map-label map-label--three">润溪湖</span><span class="map-building-label">前湖校区 · 北院</span><span class="map-water"></span>
        ${toilets.map((toilet) => `<button class="toilet-pin ${toilet.id === selected.id ? "is-active" : ""}" type="button" data-action="select-toilet" data-id="${toilet.id}" data-search="${escapeHtml(`${toilet.name} ${toilet.landmark} ${toilet.tags.join(" ")}`)}" style="left:${toilet.x}%;top:${toilet.y}%" ${toiletMatches(toilet, state.mapQuery, state.mapFilter) ? "" : "hidden"} aria-label="${escapeHtml(toilet.name)}，${toilet.distance} 米"><span class="toilet-pin__dot"><span>🚽</span></span><span class="toilet-pin__label">${escapeHtml(toilet.landmark)}</span></button>`).join("")}
        <span class="you-marker" style="left:${currentLocation().x}%;top:${currentLocation().y}%"><i></i><span>你在这</span></span>
        <div class="map-tools"><button class="map-tool" type="button" data-action="map-locate" aria-label="定位">${icon("navigation")}</button><button class="map-tool" type="button" data-action="map-refresh" aria-label="刷新">${icon("refresh")}</button></div>
        <span class="map-legend"><i></i>厕所 <i></i>你</span>
      </div>
      <div class="toilet-sheet">
        <div class="toilet-sheet__head"><span class="review-place__icon">${icon("toilet")}</span><div><h3>${escapeHtml(selected.name)}</h3><p>${escapeHtml(selected.landmark)} · ${escapeHtml(selected.building)} ${escapeHtml(selected.floor)} · ${escapeHtml(selected.openHours)}</p></div><div class="toilet-head-actions"><span class="toilet-sheet__badge">${selected.rating.toFixed(1)} 💩</span><button class="toilet-save ${isFavorite(selected.id) ? "is-on" : ""}" type="button" data-action="toggle-favorite" data-id="${selected.id}" aria-label="${isFavorite(selected.id) ? "取消收藏" : "收藏这个厕所"}" aria-pressed="${isFavorite(selected.id)}">${icon("heart")}</button></div></div>
        <div class="toilet-bond ${selectedBond ? "" : "toilet-bond--empty"}">
          ${selectedBond
            ? `<span>你与这里 <strong>Lv.${selectedBond.level} ${escapeHtml(selectedBond.title)}</strong></span><span>${selectedBond.checkins} 次 · 连续 ${selectedBond.streak} 天 · ${selectedBond.todayChecked ? "今日已打卡" : "今日可结算"}</span><i><b style="--bond-progress:${selectedBond.progress}%"></b></i>`
            : `<span>还没和这个坑位混熟</span><span>首次打卡可获得坑位亲密度和便便币</span>`}
        </div>
        <div class="toilet-facts">
          <span><b>${selected.stalls}</b> 个坑位</span><span>${selected.hasPaper ? "有纸" : "无纸"}</span><span>${selected.accessible ? "无障碍" : "普通"}</span><span>${selected.open24h ? "24h" : "非24h"}</span>
        </div>
        ${selected.photos && selected.photos.length ? `<div class="toilet-photo-strip">${selected.photos.map((photo) => `<img src="${escapeHtml(photo)}" alt="${escapeHtml(selected.name)} 图片导航" loading="lazy">`).join("")}</div>` : ""}
        <p class="toilet-note">${escapeHtml(selected.notes)}</p>
        <div class="toilet-sheet__foot"><span class="toilet-distance">直线 <strong>${selected.distance}m</strong> · 步行约 ${Math.max(1, Math.ceil(selected.distance / 70))} 分钟</span><div class="toilet-foot-actions"><button class="ghost-mini" type="button" data-action="route-preview" data-id="${selected.id}">图片导航</button><button class="navigate-button" type="button" data-action="navigate" data-id="${selected.id}">${icon("navigation")} 出发</button></div></div>
      </div>
      <div class="nearby-list" id="nearbyList">
        ${toilets.map((toilet) => `<button class="nearby-row" type="button" data-action="select-toilet" data-id="${toilet.id}" data-search="${escapeHtml(`${toilet.name} ${toilet.landmark} ${toilet.tags.join(" ")}`)}" ${toiletMatches(toilet, state.mapQuery, state.mapFilter) ? "" : "hidden"}><span class="nearby-icon">🚽</span><span class="nearby-info"><strong>${escapeHtml(toilet.name)}</strong><span>${escapeHtml(toilet.landmark)} · ${toilet.distance}m · ${toilet.hasPaper ? "有纸" : "无纸"}${toilet.accessible ? " · 无障碍" : ""}</span></span><span class="nearby-score">${toilet.rating.toFixed(1)} 💩</span></button>`).join("")}
        <div class="map-empty" id="mapEmpty" ${visible.length ? "hidden" : ""}>奶蛙没找到匹配的坑位。<br>降低一点要求，或者往主教学楼方向走 90 米。</div>
      </div>
      <div data-module-slot="map-extra"></div>
      <p class="map-disclaimer">${escapeHtml(p.campus.note)}</p>`;
  }

  function filterMapDom() {
    const input = $("#mapSearch");
    if (!input) return;
    state.mapQuery = input.value;
    let count = 0;
    $$(".toilet-pin", $("#page-map")).forEach((pin) => {
      const toilet = profile().toilets.find((t) => t.id === pin.dataset.id);
      const show = toilet && toiletMatches(toilet, state.mapQuery, state.mapFilter);
      pin.hidden = !show;
      if (show) count += 1;
    });
    $$(".nearby-row", $("#page-map")).forEach((row) => {
      const toilet = profile().toilets.find((t) => t.id === row.dataset.id);
      row.hidden = !(toilet && toiletMatches(toilet, state.mapQuery, state.mapFilter));
    });
    const empty = $("#mapEmpty");
    if (empty) empty.hidden = count > 0;
  }

  /* ---------- LEVEL / BADGE / STAT MODALS ---------- */

  function showLevelUp(level) {
    const avatar = DATA.avatars.find((a) => a.level === level.level);
    burstConfetti();
    openModal({
      title: `Lv.${level.level} ${level.title}`,
      subtitle: "头衔突破 · 奶蛙替你冲了一次水",
      className: "modal-sheet--levelup",
      body: `<div class="levelup-hero"><span class="levelup-rays"></span>${avatar ? `<img src="${avatar.img}" alt="${escapeHtml(avatar.name)}" class="levelup-image ${avatar.cutout ? "is-cutout" : "is-photo"}">` : `<span class="levelup-emoji">${level.icon}</span>`}<span class="levelup-lv">LV.${level.level}</span></div>
        <div class="levelup-copy"><span class="eyebrow">LEVEL UP · 新头衔已佩戴</span><h3>${escapeHtml(level.title)}</h3><p>${escapeHtml(level.desc)}</p><div class="levelup-perk">${icon("sparkle")}<span>${escapeHtml(level.perk)}</span></div>${avatar ? `<p class="levelup-unlock">新形象「${escapeHtml(avatar.name)}」已加入图鉴，可在「生活」里设为头像。</p>` : ""}</div>
        <div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">继续抽象 ${icon("arrow-right")}</button></div>`
    });
  }

  function openLevelsModal() {
    const p = profile();
    const current = p.level.level;
    openModal({
      title: "头衔路线",
      subtitle: `当前头衔积分 ${formatNumber(p.user.intimacy)} · 已解锁 ${DATA.avatars.filter((a) => a.level <= current).length} 个形象`,
      body: `<div class="level-list">${DATA.levels.map((item) => {
        const passed = item.level < current;
        const active = item.level === current;
        const delta = Math.max(0, item.threshold - p.user.intimacy);
        return `<div class="level-row ${active ? "is-current" : ""} ${passed ? "is-passed" : ""}"><span class="level-num">${passed ? icon("check") : `Lv.${item.level}`}</span><div class="level-copy"><strong>${item.icon} ${escapeHtml(item.title)}</strong><p>${escapeHtml(item.desc)}</p><span>${escapeHtml(item.perk)}</span></div><span class="level-state">${active ? "当前" : passed ? "已解锁" : `差 ${formatNumber(delta)}`}</span></div>`;
      }).join("")}</div><p class="badge-tip">头衔积分来源：打卡 +30、评价 +20、导航 +10、任务 +10–30。<br>坑位亲密度单独计算：同一个厕位每天首次打卡才结算，并产出便便币。</p><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">继续冲 ${icon("arrow-right")}</button></div>`
    });
  }

  function openBadgeModal(id) {
    const badge = profile().badges.find((b) => b.id === id);
    if (!badge) return;
    const percent = Math.min(100, badge.progress / badge.target * 100);
    openModal({
      title: badge.unlocked ? "勋章已收下" : "这枚勋章还在路上",
      subtitle: "抽象成就 · 奶蛙认证",
      body: `<div class="badge-showcase"><span class="badge-showcase__medal ${badge.unlocked ? "" : "is-locked"}">${badge.icon}</span><h3>${escapeHtml(badge.name)}</h3><p>${escapeHtml(badge.desc)}</p><div class="badge-progress"><div class="badge-progress__head"><span>成就进度</span><b>${formatNumber(badge.progress)} / ${formatNumber(badge.target)}</b></div><div class="badge-progress__bar"><i style="--badge-progress:${percent}%"></i></div></div><p class="badge-tip">${escapeHtml(badge.unlocked ? badge.hint : `解锁提示：${badge.hint}`)}</p></div><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">${badge.unlocked ? "收下这枚勋章" : "知道了，去努力"}</button></div>`
    });
  }

  function openStatModal(stat) {
    const stats = profile().user.stats;
    const info = {
      checkins: { title: "打卡厕所数", value: stats.checkins, unit: "次", emoji: "🚽", line: `你已经为 ${stats.checkins} 个坑位留下足迹，超过 87% 的校园厕友。`, detail: "其中 3 个是“没有纸但风景好”的隐藏地点，2 个是“排队 10 分钟但值得”的顶流坑位。" },
      likes: { title: "累计获赞数", value: stats.likes, unit: "赞", emoji: "❤️", line: `累计收到 ${formatNumber(stats.likes)} 个赞，平均每条评价 ${Math.round(stats.likes / Math.max(1, stats.reviews))} 个赞。`, detail: "获赞最多的评价经常提到「干净」「有纸」和“香得像酒店大堂”。看来大家真的很在意地面。" },
      reviews: { title: "贡献评价", value: stats.reviews, unit: "条", emoji: "✍️", line: `你贡献了 ${stats.reviews} 条评价，其中 ${Math.min(5, stats.reviews)} 条被厕友标记为“有用”。`, detail: "高频词：干净、纸、坑位多、风水宝地、适合摸鱼。奶蛙建议下次少写一点“香得像酒店”。" }
    }[stat];
    if (!info) return;
    openModal({
      title: info.title,
      subtitle: "数据来自 Go API · 仅统计本校园",
      body: `<div class="stat-showcase"><span class="stat-showcase__emoji">${info.emoji}</span><strong>${formatNumber(info.value)}<small>${info.unit}</small></strong><p>${escapeHtml(info.line)}</p></div><div class="stat-note">${escapeHtml(info.detail)}</div><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">继续抽象</button></div>`
    });
  }

  /* ---------- PERSONAL CENTER ---------- */

  function openPersonalInfoModal() {
    const p = profile();
    const avatar = avatarFor(p.user.avatarId);
    openModal({
      title: "个人信息",
      subtitle: "点任意一行修改。信息先用演示数据也可以。",
      body: `<div class="info-list">
        <button class="info-row" type="button" data-action="personal-info-avatar"><span>头像</span><span class="info-row__value"><img src="${avatar.img}" alt=""><b>${escapeHtml(avatar.name)}</b>${icon("chevron-right")}</span></button>
        <button class="info-row" type="button" data-action="edit-profile"><span>昵称</span><span class="info-row__value"><b>${escapeHtml(p.user.name)}</b>${icon("chevron-right")}</span></button>
        <button class="info-row" type="button" data-action="levels"><span>头衔</span><span class="info-row__value"><b>Lv.${p.level.level} ${escapeHtml(p.level.title)}</b>${icon("chevron-right")}</span></button>
        <button class="info-row" type="button" data-action="edit-profile"><span>个人简介</span><span class="info-row__value info-row__value--bio"><b>${escapeHtml(p.user.signature)}</b>${icon("chevron-right")}</span></button>
      </div><p class="badge-tip">生日、学院和登录 ID 在「编辑资料」里；头像点击后会打开形象图鉴。</p><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">返回个人中心</button></div>`
    });
  }

  function avatarGalleryMarkup() {
    const level = profile().level.level;
    return `<div class="avatar-gallery">${DATA.avatars.map((avatar) => {
      const unlocked = level >= avatar.level;
      const current = profile().user.avatarId === avatar.id;
      return `<button class="avatar-gallery__item ${unlocked ? "" : "is-locked"} ${current ? "is-current" : ""}" type="button" data-action="avatar-detail" data-id="${avatar.id}"><span><img src="${avatar.img}" alt="" loading="lazy">${unlocked ? "" : `<i>${icon("lock")}</i>`}</span><strong>${escapeHtml(avatar.name)}</strong><small>Lv.${avatar.level}${current ? " · 使用中" : ""}</small></button>`;
    }).join("")}</div>`;
  }

  function openAvatarGalleryModal() {
    openModal({
      title: "我的奶蛙形象",
      subtitle: `已解锁 ${DATA.avatars.filter((a) => a.level <= profile().level.level).length} / ${DATA.avatars.length} 个；点击查看详情。`,
      className: "modal-sheet--gallery",
      body: `${avatarGalleryMarkup()}<p class="badge-tip">形象解锁跟头衔积分相关；这里的「我的奶蛙」和生肖、壳壳分开收藏。</p><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">关闭图鉴</button></div>`
    });
  }

  function openHistoryModal() {
    const reviews = profile().reviews;
    openModal({
      title: "历史记录",
      subtitle: `共 ${reviews.length} 条寻厕足迹，按时间倒序。`,
      className: "modal-sheet--history",
      body: `${reviews.length ? `<div class="history-list">${reviews.map((review) => `<button class="history-row" type="button" data-action="review" data-id="${review.id}"><span class="history-row__date">${escapeHtml(review.date)}</span><span class="history-row__main"><strong>${escapeHtml(review.toilet)}</strong><small>${poopRating(review.rating)} · ${escapeHtml(review.area)}</small></span>${icon("chevron-right")}</button>`).join("")}</div>` : `<div class="empty-state"><span>🗒️</span><strong>还没有历史记录</strong><p>完成一次打卡后，这里会出现你的第一条足迹。</p></div>`}<div class="modal-actions"><button class="ghost-button" type="button" data-action="close-modal">关闭</button><button class="primary-button" type="button" data-action="checkin">去打卡 ${icon("arrow-right")}</button></div>`
    });
  }

  function openFavoritesModal() {
    const favorites = favoriteToilets();
    openModal({
      title: "我的收藏",
      subtitle: `${favorites.length} 个坑位 · 收藏会跟着账号保存。`,
      className: "modal-sheet--favorites",
      body: `${favorites.length ? `<div class="favorite-list">${favorites.map((toilet) => `<button class="favorite-row" type="button" data-action="favorite-open" data-id="${toilet.id}"><span class="favorite-row__icon">🚽</span><span class="favorite-row__main"><strong>${escapeHtml(toilet.name)}</strong><small>${escapeHtml(toilet.landmark)} · ${toilet.distance}m · ${toilet.hasPaper ? "有纸" : "无纸"}</small></span><span class="favorite-row__score">${toilet.rating.toFixed(1)}</span>${icon("chevron-right")}</button>`).join("")}</div>` : `<div class="empty-state"><span>💛</span><strong>还没有收藏坑位</strong><p>在地图详情点一下爱心，把救命坑位存起来。</p></div>`}<div class="modal-actions"><button class="ghost-button" type="button" data-action="go-map">去地图</button><button class="primary-button" type="button" data-action="close-modal">返回个人中心</button></div>`
    });
  }

  function rankingRows() {
    const rows = DATA.friendRanking.map((row) => ({ ...row, me: false }));
    rows.push({ name: profile().user.name, emoji: "🐸", points: profile().user.intimacy, badge: `Lv.${profile().level.level} ${profile().level.title}`, trend: "我", me: true });
    rows.sort((a, b) => b.points - a.points);
    return rows;
  }

  function openFollowingModal() {
    const rows = rankingRows();
    openModal({
      title: "关注排行",
      subtitle: "本周坑友积分榜 · 演示数据。",
      className: "modal-sheet--following",
      body: `<div class="follow-list">${rows.map((row, index) => `<div class="follow-row ${row.me ? "is-me" : ""}"><span class="follow-rank">${String(index + 1).padStart(2, "0")}</span><span class="follow-avatar">${row.emoji}</span><span class="follow-copy"><strong>${escapeHtml(row.name)}${row.me ? "（我）" : ""}</strong><small>${escapeHtml(row.badge)}</small></span><span class="follow-score">${formatNumber(row.points)}</span>${row.me ? `<span class="follow-me">我</span>` : `<button class="follow-button" type="button" data-action="fake-follow">关注</button>`}</div>`).join("")}</div><p class="badge-tip">榜单和关注按钮目前都是演示交互，不写真实社交关系。</p><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">返回个人中心</button></div>`
    });
  }

  function openMyFrogsModal() {
    const p = profile();
    const z = currentZodiac();
    const unlocked = DATA.avatars.filter((a) => a.level <= p.level.level).length;
    openModal({
      title: "我的奶蛙",
      subtitle: `形象 ${unlocked}/${DATA.avatars.length} · 本命 ${z ? z.chen : "待填写"} · 壳壳 ${p.pet.stage.name}`,
      className: "modal-sheet--myfrogs",
      body: `<div class="myfrog-section"><div class="meta-line"><span>我的形象</span><b>${unlocked} 个已解锁</b></div>${avatarGalleryMarkup()}</div><div class="myfrog-section"><div class="meta-line"><span>我的本命</span><button type="button" data-action="zodiac">查看生肖图鉴 ${icon("chevron-right")}</button></div>${z ? `<div class="myfrog-zodiac"><img src="${z.image}" alt="${escapeHtml(z.chen)}"><div><strong>${escapeHtml(z.name)} · ${escapeHtml(z.chen)}</strong><p>${escapeHtml(z.trait)}</p></div></div>` : `<div class="empty-state empty-state--small"><span>🎂</span><strong>还没有本命生肖</strong><p>在编辑资料中填写生日即可唤醒。</p></div>`}</div><div class="myfrog-section"><div class="meta-line"><span>我的壳壳</span><button type="button" data-action="go-life-pet">去生活页 ${icon("chevron-right")}</button></div><div class="myfrog-pet"><img src="${p.pet.stage.image}" alt="${escapeHtml(p.pet.name)}"><div><strong>${escapeHtml(p.pet.name)} · ${escapeHtml(p.pet.stage.name)}</strong><p>成长值 ${p.pet.exp} · 便便币 ${p.pet.points} · 库存 ${p.pet.inventory.snack + p.pet.inventory.toy + p.pet.inventory.bubble}</p></div></div></div><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">收好我的奶蛙</button></div>`
    });
  }

  function openLocationPicker() {
    openModal({
      title: "当前定位",
      subtitle: "演示版本不调用系统 GPS；下面三个位置都是假数据，用来演示交互。",
      className: "modal-sheet--location",
      body: `<div class="location-list">${DATA.fakeLocations.map((location) => `<button class="location-row ${state.locationId === location.id ? "is-active" : ""}" type="button" data-action="pick-location" data-id="${location.id}"><span class="location-row__pin">${icon("location")}</span><span><strong>${escapeHtml(location.label)}</strong><small>${location.id === "main" ? "默认 · 主教学楼附近" : "手动选择 · 演示定位"}</small></span>${state.locationId === location.id ? icon("check") : icon("chevron-right")}</button>`).join("")}</div><p class="badge-tip">真正的地图定位和导航不在 MVP 范围内；这里只改变“当前定位”文案和示意点位置。</p><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">保持当前定位</button></div>`
    });
  }

  async function toggleFavorite(toiletId, button) {
    await perform(button, async () => {
      const response = await API.toggleFavorite(toiletId);
      applyResponse(response, { toast: true });
    }, "收藏中…");
  }

  function openReviewDetail(id) {
    const review = profile().reviews.find((r) => r.id === id);
    if (!review) return;
    openModal({
      title: review.toilet,
      subtitle: `${review.area} · ${review.distance} · ${review.date}`,
      body: `<div class="review-detail"><div class="review-detail__rating">${poopRating(review.rating)}<span>${Number(review.rating).toFixed(1)} / 5.0</span></div><div class="review-tags">${review.tags.map((tag) => `<span class="review-tag">${escapeHtml(tag)}</span>`).join("")}</div><p>${escapeHtml(review.text)}</p>${review.img ? `<img src="${review.img}" alt="${escapeHtml(review.caption)}" style="object-position:${review.imgPosition}">` : ""}<div class="review-detail__foot"><span>${icon("heart")} ${formatNumber(review.likes)} 人觉得这条有用</span><span>奶蛙认证 · 真实体验</span></div></div><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">关闭</button></div>`
    });
  }

  /* ---------- AVATAR / ZODIAC / CHECKIN ---------- */

  function openAvatarModal(id) {
    const avatar = DATA.avatars.find((a) => a.id === id);
    if (!avatar) return;
    const unlocked = profile().level.level >= avatar.level;
    const current = profile().user.avatarId === id;
    openModal({
      title: avatar.name,
      subtitle: `${avatar.rarity} · 图鉴第 ${DATA.avatars.indexOf(avatar) + 1} 号`,
      body: `<div class="avatar-detail"><span class="avatar-detail__art ${unlocked ? "" : "is-locked"}" style="--avatar-bg:${avatar.bg}"><img src="${avatar.img}" alt="${escapeHtml(avatar.name)}" class="${avatar.cutout ? "" : "is-photo"}">${unlocked ? "" : `<span>${icon("lock")} 需要 Lv.${avatar.level}</span>`}</span><p class="avatar-detail__quote">“${escapeHtml(avatar.quote)}”</p><div class="avatar-detail__meta"><span>解锁条件 <b>Lv.${avatar.level} ${escapeHtml(DATA.levels[avatar.level - 1].title)}</b></span><span>稀有度 <b>${avatar.rarity}</b></span></div></div>${unlocked ? `<div class="modal-actions"><button class="primary-button" type="button" data-action="${current ? "close-modal" : "set-avatar"}" data-id="${avatar.id}">${current ? "当前正在使用" : "设为我的头像"} ${current ? "" : icon("check")}</button></div>` : `<div class="unlock-hint"><strong>当前头衔积分 ${formatNumber(profile().user.intimacy)}</strong><span>还差 ${formatNumber(Math.max(0, DATA.levels[avatar.level - 1].threshold - profile().user.intimacy))} 头衔分。</span></div><div class="modal-actions"><button class="primary-button" type="button" data-action="levels">查看升级路线 ${icon("chevron-right")}</button></div>`}`
    });
  }

  function openZodiacModal(id) {
    const z = DATA.zodiacs.find((item) => item.id === id);
    if (!z) return;
    const current = currentZodiac();
    const active = current && current.id === id;
    openModal({
      title: `${z.name} · ${z.chen}`,
      subtitle: "十二生肖奶蛙图鉴",
      body: `<div class="zodiac-modal"><span class="zodiac-modal__art"><img src="${z.image}" alt="${escapeHtml(z.chen)}生肖奶蛙"></span><p>${escapeHtml(z.trait)}</p>${active ? `<div class="unlock-hint"><strong>这是你的本命生肖奶蛙</strong><span>出生日期：${escapeHtml(profile().user.birthday || "")}</span></div>` : `<div class="unlock-hint"><strong>还没有被你的生日唤醒</strong><span>修改生日，就能把本命奶蛙换成它。</span></div>`}</div><div class="modal-actions"><button class="primary-button" type="button" data-action="${active ? "close-modal" : "edit-profile"}">${active ? "收下本命" : "修改生日"}</button></div>`
    });
  }

  function openCheckinModal(toiletId = state.selectedToilet) {
    const p = profile();
    const selected = p.toilets.find((t) => t.id === toiletId) || p.closestToilet;
    openModal({
      title: "今天，在哪里解放？",
      subtitle: "打卡 +30 头衔分；写 10 字以上评价再 +20。每个坑位每天只结算一次坑位亲密度和便便币。",
      className: "modal-sheet--checkin",
      body: `<form id="checkinForm">
        <div class="modal-section"><h3>选择坑位</h3><div class="toilet-picker">${p.toilets.map((toilet) => `<button class="toilet-option ${toilet.id === selected.id ? "is-selected" : ""}" type="button" data-action="pick-toilet" data-id="${toilet.id}"><span class="toilet-option__emoji">🚽</span><span class="toilet-option__copy"><strong>${escapeHtml(toilet.name)}</strong><span>${escapeHtml(toilet.landmark)} · ${toilet.distance}m${bondFor(toilet.id) ? ` · Lv.${bondFor(toilet.id).level} 坑位关系` : ""}</span></span><span class="toilet-option__radio"></span></button>`).join("")}</div></div>
        <div class="modal-section"><h3>坑位打分（用 💩 代替星星）</h3><div class="poop-picker"><div class="poop-picker__buttons" role="group" aria-label="评分">${[1,2,3,4,5].map((v) => `<button class="is-on" type="button" data-action="set-poop" data-value="${v}" aria-label="${v} 坨">💩</button>`).join("")}</div><small id="poopScoreLabel">5.0 · 天堂级体验</small></div></div>
        <div class="modal-section"><h3>贴几个标签</h3><div class="tag-picker">${["有纸","干净","坑位多","无障碍","风水宝地","适合摸鱼","信号满格","无纸警告"].map((tag) => `<button type="button" data-action="toggle-tag" data-tag="${tag}">${tag}</button>`).join("")}</div></div>
        <div class="modal-section"><h3>说点什么 <em style="font-weight:500;color:#9c8a72">（选填，10 字以上完成任务）</em></h3><textarea class="modal-textarea" id="checkinText" maxlength="300" placeholder="比如：干净、有纸、镜子亮，唯一缺点是香得像酒店大堂…"></textarea></div>
        <div class="modal-actions"><button class="ghost-button" type="button" data-action="close-modal">先不拉了</button><button class="primary-button" type="submit">完成打卡 ${icon("arrow-right")}</button></div>
      </form>`
    });
  }

  function openInviteModal() {
    openModal({
      title: "邀请一位厕友",
      subtitle: "分享主页，双方各得 15 头衔分（演示版只记录你这一侧任务）",
      body: `<div class="invite-card"><div class="invite-card__top"><div><h3>有厕所，一起上。</h3><p>把奶蛙主页发给那个总在群里问“谁有纸”的人。</p></div><span class="lab-badge">NCU</span></div><div class="invite-card__code"><strong>${DATA.app.invitationCode}</strong><button type="button" data-action="copy-invite">${icon("copy")} 复制邀请码</button></div><img class="invite-card__mascot" src="assets/images/milk-poop.webp" alt="" aria-hidden="true"></div><div class="modal-actions"><button class="ghost-button" type="button" data-action="close-modal">下次一定</button><button class="primary-button" type="button" data-action="share-invite">分享给厕友 ${icon("share")}</button></div><p class="badge-tip">邀请任务由 Go API 记录，刷新页面也不会丢。</p>`
    });
  }

  function openPaperModal() {
    openModal({
      title: "SOS · 纸巾告急",
      subtitle: "前湖校区 · 500m 内厕友可收到",
      body: `<div class="paper-sos"><img src="assets/images/frog-crawl-card.webp" alt="趴在地上的奶蛙"><div><h3>快给我纸！！！<br>在线等，挺急的。</h3><p>发送一条匿名广播，附近厕友会收到你的求助。匿名广播不显示真名，只显示“某位正在蹲着的人”。</p><span class="paper-sos__code">匿名广播 · 不暴露头像</span></div></div><div class="modal-actions"><button class="ghost-button" type="button" data-action="close-modal">我再想想</button><button class="primary-button" type="button" data-action="broadcast-paper">发起求纸广播 ${icon("send")}</button></div><p class="badge-tip">奶蛙提示：真正的厕友情，从递纸开始。收到纸后记得说谢谢。</p>`
    });
  }

  function openServiceModal(index) {
    const service = profile().services[index];
    if (!service) return;
    openModal({
      title: service.title,
      subtitle: "南大家园 · 校园服务",
      body: `<div class="service-modal"><span class="service-modal__icon">${service.icon}</span><h3>${escapeHtml(service.desc)}</h3><p>${escapeHtml(DATA.servicesNote)}</p><div class="service-modal__meta"><span>接口预留</span><span>由队友接入南大家园</span></div></div><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">知道了</button></div>`
    });
  }

  /* ---------- SETTINGS / EDIT / COMPOSE ---------- */

  function openNotificationsModal() {
    const p = profile();
    openModal({
      title: "奶蛙通知",
      subtitle: `${p.notices.length} 条未读 · 都和处理厕所有关`,
      body: `<div class="notice-list">${p.notices.map((notice) => `<div class="notice-card"><span class="notice-card__icon">${notice.icon}</span><div class="notice-card__copy"><strong>${escapeHtml(notice.title)}</strong><p>${escapeHtml(notice.text)}</p></div><span class="notice-card__time">${escapeHtml(notice.time)}</span></div>`).join("")}</div><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">全部知道了</button></div>`
    });
  }

  function openSettingsModal() {
    const p = profile();
    openModal({
      title: "设置",
      subtitle: "Go 后端会记住你，浏览器只记住主题和大字模式。",
      body: `<div class="settings-list">
        <button class="settings-row" type="button" data-action="edit-profile"><span class="settings-row__icon">🪪</span><span class="settings-row__copy"><strong>编辑个人资料</strong><span>昵称、生日、学院、签名与头像</span></span><span class="settings-row__value">@${escapeHtml(p.user.handle)}</span>${icon("chevron-right")}</button>
        <button class="settings-row" type="button" data-action="toggle-large"><span class="settings-row__icon">🔎</span><span class="settings-row__copy"><strong>大字模式</strong><span>放大关键文字，给夜里看不清的自己</span></span><span class="settings-row__value">${largeModeEnabled() ? "已开启" : "关闭"}</span>${icon("chevron-right")}</button>
        <button class="settings-row" type="button" data-action="about"><span class="settings-row__icon">🐞</span><span class="settings-row__copy"><strong>关于奶蛙寻厕 v2</strong><span>Go API ${p.meta.version} · 数据持久化</span></span>${icon("chevron-right")}</button>
        <button class="settings-row" type="button" data-action="open-api"><span class="settings-row__icon">🛠️</span><span class="settings-row__copy"><strong>团队接口状态</strong><span>用户 / 厕所 / 评分 / 宠物 API</span></span><span class="settings-row__value">Go</span>${icon("chevron-right")}</button>
      </div>
      <div class="theme-section">
        <div class="section-heading" style="margin-bottom:5px"><div><h2 style="font-size:12px">主题</h2><p>同一个奶蛙，三种前湖颜色。</p></div><span class="count-stamp">THEME</span></div>
        <div class="theme-picker">${DATA.themes.map((theme) => `<button class="theme-choice ${state.theme === theme.id ? "is-active" : ""}" type="button" data-action="set-theme" data-theme-id="${theme.id}"><span class="theme-choice__swatch" style="--swatch:${theme.swatch}"></span><strong>${escapeHtml(theme.name)}</strong><small>${escapeHtml(theme.note)}</small></button>`).join("")}</div>
      </div>
      <div class="account-facts"><span>${escapeHtml(p.user.account)}</span><span>${escapeHtml(p.user.college || "未填学院")}</span><span>${escapeHtml(p.user.birthday || "未填生日")}</span></div>
      <div class="modal-actions"><button class="ghost-button" type="button" data-action="close-modal">关闭</button><button class="primary-button" type="button" data-action="logout">退出登录 ${icon("arrow-right")}</button></div>
      <p class="badge-tip">账号数据存储于本机 Go 服务的 data/naiwa.json；密码使用 PBKDF2-HMAC-SHA256 加盐哈希。</p>`
    });
  }

  function openEditModal() {
    const p = profile();
    openModal({
      title: "编辑资料",
      subtitle: "你的生日决定本命生肖奶蛙，修改后立即重算。",
      body: `<form id="editProfileForm">
        <label class="field" for="editName"><span class="field__label">昵称</span><span class="field__box">${icon("user")}<input id="editName" type="text" maxlength="12" value="${escapeHtml(p.user.name)}" required></span></label>
        <label class="field" for="editBirthday"><span class="field__label">生日</span><span class="field__box">${icon("calendar")}<input id="editBirthday" type="date" value="${escapeHtml(p.user.birthday || "")}" required></span></label>
        <label class="field" for="editCollege"><span class="field__label">学院</span><span class="field__box">${icon("flag")}<input id="editCollege" type="text" maxlength="20" value="${escapeHtml(p.user.college || "")}" placeholder="比如：信息工程学院"></span></label>
        <label class="field" for="editSignature"><span class="field__label">个性签名</span><span class="field__box">${icon("edit")}<input id="editSignature" type="text" maxlength="60" value="${escapeHtml(p.user.signature)}"></span></label>
        <div class="zodiac-preview zodiac-preview--edit" id="editZodiacPreview" hidden><span class="zodiac-preview__art"><img alt="" id="editZodiacImg"></span><div><span class="eyebrow">YOUR ZODIAC NAIWA</span><strong id="editZodiacName">等待生日</strong><p id="editZodiacText"></p></div><span class="zodiac-preview__stamp" id="editZodiacChen">?</span></div>
        <div class="avatar-edit-row"><span class="avatar-edit-row__preview">${getAvatarMarkup(avatarFor(p.user.avatarId))}</span><div><strong>当前形象：${escapeHtml(avatarFor(p.user.avatarId).name)}</strong><p>想换形象？去「生活 · 形象图鉴」解锁更多抽象形态。</p><button type="button" class="text-link" data-tablink="life">打开图鉴</button></div></div>
        <p class="form-error" id="editError" role="alert"></p>
        <div class="modal-actions"><button class="ghost-button" type="button" data-action="close-modal">取消</button><button class="primary-button" type="submit">保存资料 ${icon("check")}</button></div>
      </form>`
    });
    updateEditZodiac();
  }

  function updateEditZodiac() {
    const input = $("#editBirthday");
    if (!input) return;
    const z = zodiacFromBirthday(input.value);
    const preview = $("#editZodiacPreview");
    if (!preview) return;
    if (!z) { preview.hidden = true; return; }
    preview.hidden = false;
    $("#editZodiacImg").src = z.image;
    $("#editZodiacName").textContent = `${z.name} · ${z.chen}`;
    $("#editZodiacText").textContent = z.trait;
    $("#editZodiacChen").textContent = z.chen.slice(-1);
  }

  function openComposeModal() {
    openModal({
      title: "发一条有味道的动态",
      subtitle: "支持发疯、求助、厕所文学，不支持发定位骗纸。",
      body: `<form id="composeForm"><div class="compose-user"><span class="composer__avatar">${getAvatarMarkup(avatarFor(profile().user.avatarId))}</span><div><strong>${escapeHtml(profile().user.name)}</strong><span>将以 Lv.${profile().level.level} ${escapeHtml(profile().level.title)} 的身份发布</span></div></div><textarea class="modal-textarea" id="composeText" maxlength="220" placeholder="说点什么… 比如：今天在图书馆二楼发现一个带窗的坑位，阳光洒下来那一刻，我原谅了早八。"></textarea><div class="compose-tips"><button type="button" data-action="compose-topic"># 憋不住文学</button><button type="button" data-action="compose-topic"># 厕所文学</button><button type="button" data-action="compose-topic"># 风水宝地</button><span>220 字以内</span></div><div class="modal-actions"><button class="ghost-button" type="button" data-action="close-modal">再想想</button><button class="primary-button" type="submit">发布 ${icon("send")}</button></div></form>`
    });
  }

  function openPostComment(postId) {
    const post = profile().posts.find((item) => item.id === postId);
    if (!post) return;
    openModal({
      title: "评论区",
      subtitle: "目前只有奶蛙值班，它不太会说话。",
      body: `<div class="comment-preview"><span class="post-avatar" style="background:${post.avatarBg}">${post.avatarEmoji}</span><div><strong>${escapeHtml(post.user)}</strong><p>${escapeHtml(post.text)}</p></div></div><div class="comment-list">${DATA.virtualComments.map((comment) => `<div class="comment-row"><span class="post-avatar" style="background:${comment.bg}">${comment.emoji}</span><div><strong>${escapeHtml(comment.user)}</strong><p>${escapeHtml(comment.text)}</p></div></div>`).join("")}</div><p class="badge-tip">评论区为演示虚拟数据，真实评论接口预留在 <code>web/js/modules/README.md</code>。</p><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">关闭评论区</button></div>`
    });
  }

  function openPetStage(stageNumber) {
    const stage = DATA.petStages.find((item) => item.stage === Number(stageNumber));
    if (!stage) return;
    const current = profile().pet.stage.stage;
    openModal({ title: stage.name, subtitle: `壳壳成长图鉴 · STAGE ${stage.stage}`, body: `<div class="pet-stage-modal"><img src="${stage.image}" alt="${escapeHtml(stage.name)}"><h3>${escapeHtml(stage.subtitle)}</h3><p>${escapeHtml(stage.desc)}</p><div class="pet-stage-modal__meta"><span>解锁成长值 <b>${stage.threshold}</b></span><span>${stage.next ? `下一阶段 <b>${stage.next}</b>` : "已封顶"}</span></div><span class="pet-stage-modal__badge">${stage.stage <= current ? "已解锁" : "未解锁"}</span></div><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">${stage.stage === current ? "正在陪它" : "继续养壳壳"}</button></div>` });
  }

  function openRenamePet() {
    const pet = profile().pet;
    openModal({ title: "给壳壳改名", subtitle: "1–8 个字，别叫它“屎”就行。", body: `<form id="renamePetForm"><label class="field" for="petName"><span class="field__label">宠物名</span><span class="field__box">${icon("edit")}<input id="petName" type="text" maxlength="8" value="${escapeHtml(pet.name)}" required></span></label><p class="form-error" id="petNameError"></p><div class="modal-actions"><button class="ghost-button" type="button" data-action="close-modal">取消</button><button class="primary-button" type="submit">保存名字 ${icon("check")}</button></div></form>` });
  }

  function openWelcomeModal() {
    const z = currentZodiac();
    openModal({
      title: "厕神降临",
      subtitle: "NAIWA · 新厕友欢迎仪式",
      className: "modal-sheet--welcome",
      body: `<div class="welcome-scene ${z ? "is-zodiac" : ""}"><img src="${z ? z.image : "assets/images/frog-angel-card.webp"}" alt="生肖奶蛙" class="${z ? "is-zodiac" : ""}"><span class="welcome-halo"></span><p>${z ? `“${escapeHtml(z.chen)}奶蛙，<br>报到。”` : "“神降临了。<br>准备好拉屎了吗？”"}</p></div><div class="welcome-copy"><p>从今天起，你将在奶蛙的注视下寻找前湖的每一个坑位。记得：</p><ul><li>有纸时，不要声张；没纸时，立刻广播。</li><li>评价可以抽象，但坐标必须真实。</li><li>头衔积分越高，能解锁的奶蛙和奶屎越多。</li><li>同一个厕所坚持打卡，坑位亲密度会产出便便币，给壳壳换口粮。</li></ul></div><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">接受神谕，开始找厕所 ${icon("arrow-right")}</button></div>`
    });
  }

  function openAbout() {
    openModal({
      title: "关于奶蛙寻厕 v2",
      subtitle: "南昌大学前湖校区 · Go 全栈实验",
      body: `<div class="about-card"><img src="assets/images/frog-sit.webp" alt="窗边的奶蛙"><p>这是一个“认真找厕所、顺便发疯”的校园 H5。用户、坑位亲密度、头衔积分、评价、任务、宠物和社区动态由 Go 服务持久化；前端负责适配手机端的南大家园使用场景。</p><p>校园事实参考南昌大学国际教育学院校园生活页面与官方校园导视；厕所实际位置、开放时间和无障碍情况请以现场为准。</p><span>Go ${profile().meta.version} · PBKDF2 · Cookie Session · JSON Store</span></div><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">知道了</button></div>`
    });
  }

  function openAPIInfo() {
    openModal({
      title: "团队接口状态",
      subtitle: "给另外两位后端 / 前端同学的合并提示",
      body: `<div class="api-status"><div><span>认证 / 用户信息</span><b>GET /api/me · PATCH /api/me</b></div><div><span>厕所设施目录</span><b>GET /api/toilets</b></div><div><span>打分 / 评价</span><b>POST /api/checkins · POST /api/reviews/:id/like</b></div><div><span>坑位亲密度 / 任务</span><b>GET /api/me · POST /api/tasks/:id/claim</b></div><div><span>宠物养成 / 小卖部</span><b>POST /api/pet/care · POST /api/pet/shop</b></div><div><span>社区动态</span><b>POST /api/posts</b></div></div><p class="badge-tip">完整字段见项目 docs/API.md。队友的楼层、无障碍、图片导航、坑位数量可以继续扩展 Toilet 模型；前端地图读取的是同一个接口。</p><div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">收到</button></div>`
    });
  }

  function openRoutePreview(toiletId) {
    const toilet = profile().toilets.find((t) => t.id === toiletId) || selectedToilet();
    openModal({
      title: "图片导航 · 预览",
      subtitle: `${toilet.name} · ${toilet.distance}m`,
      body: `<div class="route-preview"><img src="assets/images/frog-point-card.webp" alt="奶蛙指路"><div class="route-preview__path"><span>你</span><i></i><b>${toilet.distance}m</b><i></i><span>🚽</span></div><p>${escapeHtml(toilet.notes)}</p><div class="route-preview__facts"><span>${escapeHtml(toilet.building)} ${escapeHtml(toilet.floor)}</span><span>${toilet.stalls} 个坑位</span><span>${escapeHtml(toilet.openHours)}</span></div></div><div class="modal-actions"><button class="ghost-button" type="button" data-action="close-modal">先看看</button><button class="primary-button" type="button" data-action="navigate" data-id="${toilet.id}">开始导航 ${icon("navigation")}</button></div>`
    });
  }

  /* ---------- ACTIONS ---------- */

  async function perform(button, fn, loadingLabel = "处理中…") {
    if (state.busy) return;
    state.busy = true;
    setBusy(button, true, loadingLabel);
    try {
      await fn();
    } catch (error) {
      handleError(error);
    } finally {
      state.busy = false;
      if (button && button.isConnected) setBusy(button, false);
    }
  }

  async function likeReview(id) {
    try {
      const response = await API.likeReview(id);
      applyResponse(response, { toast: false });
      showToast("点赞已更新", "❤️", 1500);
    } catch (error) { handleError(error); }
  }

  async function claimTask(id) {
    try {
      const response = await API.claimTask(id);
      applyResponse(response);
    } catch (error) { handleError(error); }
  }

  async function navigateToilet(id) {
    const toilet = profile().toilets.find((t) => t.id === id) || selectedToilet();
    state.selectedToilet = toilet.id;
    closeModal();
    try {
      const response = await API.navigation(toilet.id);
      applyResponse(response, { toast: false });
      openNavModal(toilet);
      if (response.gained) showToast(`首次导航 +${response.gained} 头衔分，路线已记录。`, "🧭", 2200);
      else showToast("路线已刷新，奶蛙建议现在出发。", "🧭", 1600);
    } catch (error) { handleError(error); }
  }

  function openNavModal(toilet) {
    openModal({
      title: "奶蛙导航 · 模拟",
      subtitle: `${toilet.name} · 直线 ${toilet.distance}m · 演示路线，不获取真实定位`,
      className: "modal-sheet--nav",
      body: `<div class="nav-simulation"><span class="nav-simulation__text">已避开：饭点人流 / 拖地水渍 / 正在维修的隔间</span><span class="nav-simulation__route"></span><span class="nav-simulation__pin"><span>🚽</span></span><img class="nav-simulation__frog" src="assets/images/mascot-peace.webp" alt="带路的奶蛙"></div><div class="nav-stats"><div class="nav-stat"><span>预计用时</span><strong>${Math.max(1, Math.ceil(toilet.distance / 70))} 分钟</strong></div><div class="nav-stat"><span>沿途纸量</span><strong>${toilet.hasPaper ? "充足" : "自备"}</strong></div><div class="nav-stat"><span>排队预测</span><strong>${toilet.rating >= 4.6 ? "0 人" : "3 人"}</strong></div></div><p class="nav-tip">${escapeHtml(toilet.notes)}。奶蛙会在你到达时提醒你：别忘了冲水。</p><div class="modal-actions"><button class="ghost-button" type="button" data-action="close-modal">取消</button><button class="primary-button" type="button" data-action="nav-arrive" data-id="${toilet.id}">假装到达 · 打卡 ${icon("flag")}</button></div>`
    });
  }

  async function submitCheckin(form) {
    const p = profile();
    const option = $(".toilet-option.is-selected", form);
    const toiletId = option ? option.dataset.id : selectedToilet().id;
    const rating = $$(".poop-picker__buttons button.is-on", form).length || 5;
    const tags = $$(".tag-picker button.is-selected", form).map((button) => button.dataset.tag);
    const text = $("#checkinText", form).value.trim();
    const button = $("button[type=submit]", form);
    setBusy(button, true, "正在写入 Go 数据库…");
    try {
      const response = await API.checkin({ toiletId, rating, tags, text });
      applyResponse(response, { close: true, toast: false });
      if (response.levelUp) {
        setTimeout(() => showToast(response.message || "打卡成功", "🚽", 2200), 300);
      } else {
        showToast(response.message || "打卡成功", "🚽", 2400);
      }
    } catch (error) {
      handleError(error);
      setBusy(button, false);
    }
  }

  async function setAvatar(id) {
    try {
      const response = await API.setAvatar(id);
      applyResponse(response, { close: true });
    } catch (error) { handleError(error); }
  }

  async function petCare(action, button) {
    const care = petItemForAction(action);
    const item = care ? DATA.petItems.find((entry) => entry.id === care.item) : null;
    if (!item) return;
    if (petStock(item.id) <= 0) {
      openPetShopModal();
      showToast(`背包里没有${item.name}，先用便便币兑换一个。`, "🛒", 2600);
      return;
    }
    await perform(button, async () => {
      const response = await API.petCare(action);
      applyResponse(response);
    }, "壳壳正在享受…");
  }

  function openPetShopModal() {
    const pet = profile().pet;
    openModal({
      title: "壳壳小卖部",
      subtitle: "便便币只能通过坑位打卡获得；每个坑位每天结算一次。",
      className: "modal-sheet--petshop",
      body: `<div class="pet-wallet pet-wallet--modal"><span>💩币 <strong>${pet.points}</strong></span><span>今日已赚 <b>+${pet.dailyEarned}</b></span><span>库存 ${pet.inventory.snack + pet.inventory.toy + pet.inventory.bubble}</span></div>
        <div class="pet-shop-grid">${DATA.petItems.map((item) => {
          const stock = pet.inventory[item.id] || 0;
          return `<div class="pet-shop-item"><span class="pet-shop-item__icon">${item.icon}</span><div><strong>${escapeHtml(item.name)}</strong><p>${escapeHtml(item.desc)}</p><span>库存 ×${stock} · 售价 ${item.cost} 💩币</span></div><button class="pet-shop-buy" type="button" data-action="buy-pet-item" data-id="${item.id}" ${pet.points < item.cost ? "disabled" : ""}>兑换</button></div>`;
        }).join("")}</div>
        <div class="pet-shop-note"><strong>怎么赚便便币？</strong><p>在同一个厕所打卡：每日第一次结算会获得 1–3 枚便便币。连续天数 ≥3 天、坑位亲密度到 Lv.3 后会有额外加成。</p></div>
        <div class="modal-actions"><button class="primary-button" type="button" data-action="close-modal">回去看壳壳</button></div>`
    });
  }

  async function buyPetItem(id, button) {
    await perform(button, async () => {
      const response = await API.petShop(id);
      if (response.profile) setProfile(response.profile);
      renderAll({ preserveScroll: true });
      openPetShopModal();
      showToast(response.message || "兑换成功", "🛒", 2200);
    }, "兑换中…");
  }

  async function submitRenamePet(form) {
    const name = $("#petName", form).value.trim();
    if (!name || name.length > 8) {
      $("#petNameError").textContent = "名字要 1–8 个字。";
      return;
    }
    try {
      const response = await API.renamePet(name);
      applyResponse(response, { close: true });
    } catch (error) { handleError(error); }
  }

  async function submitProfile(form) {
    const nickname = $("#editName", form).value.trim();
    const birthday = $("#editBirthday", form).value;
    const college = $("#editCollege", form).value.trim();
    const signature = $("#editSignature", form).value.trim();
    if (nickname.length < 2 || nickname.length > 12) {
      $("#editError").textContent = "昵称 2–12 个字。"; return;
    }
    if (!birthday) {
      $("#editError").textContent = "生日不能为空，本命奶蛙会迷路。"; return;
    }
    try {
      const response = await API.updateMe({ nickname, birthday, college, signature });
      applyResponse(response, { close: true });
    } catch (error) { handleError(error); }
  }

  async function submitCompose(form) {
    const text = $("#composeText", form).value.trim();
    if (text.length < 2) { showToast("至少写两个字，奶蛙看不懂空气。", "✍️"); return; }
    const button = $("button[type=submit]", form);
    setBusy(button, true, "发布中…");
    try {
      const response = await API.createPost(text);
      applyResponse(response, { close: true });
      switchTab("circle");
    } catch (error) {
      handleError(error);
      setBusy(button, false);
    }
  }

  async function likePost(id) {
    try {
      const response = await API.likePost(id);
      applyResponse(response, { toast: false });
      showToast("动态点赞已更新", "❤️", 1400);
    } catch (error) { handleError(error); }
  }

  async function shareInvite() {
    const text = `我在奶蛙寻厕 Lv.${profile().level.level}「${profile().level.title}」了。邀请码 ${DATA.app.invitationCode}，下一个前湖坑位见。`;
    let ok = false;
    if (navigator.share) {
      try {
        await navigator.share({ title: "奶蛙寻厕 · 前湖校区", text, url: location.href });
        ok = true;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    if (!ok) ok = await copyText(text);
    try {
      const response = await API.share();
      applyResponse(response, { toast: false });
      showToast(ok ? "分享完成，邀请任务已记录。" : "分享失败，截图发过去也算。", "🧻");
    } catch (error) { handleError(error); }
  }

  async function claimReward(id, button) {
    await perform(button, async () => {
      const response = await API.claimReward(id);
      applyResponse(response);
    }, "兑换中…");
  }

  async function logout() {
    try { await API.logout(); } catch (error) { /* clear local UI anyway */ }
    closeModal();
    state.profile = null;
    showLogin();
    showToast("已退出登录。Go 数据还在，奶蛙等你回来。", "🐸", 2500);
  }

  /* ---------- EVENT HANDLING ---------- */

  function actionHandler(event) {
    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) return;
    const action = actionButton.dataset.action;
    const id = actionButton.dataset.id;
    switch (action) {
      case "close-modal": closeModal(); break;
      case "levels": openLevelsModal(); break;
      case "badge-detail": openBadgeModal(id); break;
      case "stat-detail": openStatModal(actionButton.dataset.stat); break;
      case "avatar-detail": openAvatarModal(id || profile().user.avatarId); break;
      case "select-avatar": {
        const avatar = DATA.avatars.find((a) => a.id === id);
        if (!avatar) break;
        if (profile().level.level < avatar.level) { showToast(`需要 Lv.${avatar.level} 才能驾驭这个形象。`, "🔒"); openAvatarModal(id); }
        else setAvatar(id);
        break;
      }
      case "set-avatar": setAvatar(id); break;
      case "checkin": openCheckinModal(); break;
      case "filter-reviews": state.reviewFilter = actionButton.dataset.filter; renderAll(); break;
      case "like-review": likeReview(id); break;
      case "review-detail": openReviewDetail(id); break;
      case "edit-profile": closeModal(); openEditModal(); break;
      case "personal-info": openPersonalInfoModal(); break;
      case "personal-info-avatar": openAvatarGalleryModal(); break;
      case "history": openHistoryModal(); break;
      case "favorites": openFavoritesModal(); break;
      case "following": openFollowingModal(); break;
      case "my-frogs": openMyFrogsModal(); break;
      case "location-picker": openLocationPicker(); break;
      case "pick-location": {
        state.locationId = actionButton.dataset.id;
        closeModal();
        renderAll({ preserveScroll: true });
        showToast(`当前定位已切换为「${currentLocation().short}」`, "📍", 2200);
        break;
      }
      case "toggle-favorite": toggleFavorite(id, actionButton); break;
      case "favorite-open": closeModal(); state.selectedToilet = id; switchTab("map"); renderAll({ preserveScroll: false }); break;
      case "fake-follow": {
        const on = actionButton.classList.toggle("is-on");
        actionButton.textContent = on ? "已关注" : "关注";
        showToast(on ? "已关注（演示互动）" : "已取消关注", "👀", 1500);
        break;
      }
      case "paper-sos": openPaperModal(); break;
      case "broadcast-paper": broadcastPaper(); break;
      case "invite": openInviteModal(); break;
      case "copy-invite": copyInvite(); break;
      case "share-invite": shareInvite(); break;
      case "notifications": openNotificationsModal(); break;
      case "settings": openSettingsModal(); break;
      case "toggle-large": {
        setLargeMode(!largeModeEnabled());
        closeModal();
        openSettingsModal();
        showToast(largeModeEnabled() ? "大字模式已开启。" : "大字模式已关闭。", "🔎", 1600);
        break;
      }
      case "set-theme": {
        const theme = actionButton.dataset.themeId;
        applyTheme(theme);
        closeModal();
        openSettingsModal();
        const name = DATA.themes.find((item) => item.id === theme)?.name || "主题";
        showToast(`已切换到「${name}」主题。`, "🎨", 1800);
        break;
      }
      case "logout": logout(); break;
      case "about": openAbout(); break;
      case "open-api": openAPIInfo(); break;
      case "service": openServiceModal(Number(actionButton.dataset.index)); break;
      case "go-map": closeModal(); switchTab("map"); break;
      case "go-life-pet": closeModal(); switchTab("life"); setTimeout(() => { els.scroll.scrollTop = 250; }, 80); break;
      case "select-toilet":
        state.selectedToilet = id;
        switchTab("map");
        renderAll({ preserveScroll: true });
        break;
      case "navigate": navigateToilet(id); break;
      case "route-preview": openRoutePreview(id); break;
      case "nav-arrive": closeModal(); openCheckinModal(id); break;
      case "map-filter": state.mapFilter = actionButton.dataset.filter; renderAll(); break;
      case "map-filter-cycle": {
        const filters = ["全部", "有纸", "无障碍", "24h", "坑位多", "母婴室", "夜间开放"];
        const next = filters[(filters.indexOf(state.mapFilter) + 1) % filters.length];
        state.mapFilter = next; renderAll();
        showToast(`筛选：${next}`, "🔎", 1200);
        break;
      }
      case "map-locate": openLocationPicker(); break;
      case "map-refresh": showToast("地图情报已刷新。", "🔄", 1400); break;
      case "pick-toilet":
        $$(".toilet-option", els.modal).forEach((el) => el.classList.toggle("is-selected", el === actionButton));
        state.selectedToilet = id;
        break;
      case "set-poop": {
        const value = Number(actionButton.dataset.value);
        $$(".poop-picker__buttons button", els.modal).forEach((el, i) => el.classList.toggle("is-on", i < value));
        const labels = ["", "1.0 · 灾难现场", "2.0 · 勉强能蹲", "3.0 · 普通水平", "4.0 · 体验不错", "5.0 · 天堂级体验"];
        const label = $("#poopScoreLabel");
        if (label) label.textContent = labels[value] || labels[5];
        break;
      }
      case "toggle-tag": actionButton.classList.toggle("is-selected"); break;
      case "claim-task": claimTask(id); break;
      case "task-action": handleTaskAction(id, actionButton.dataset.target); break;
      case "pet-care": petCare(actionButton.dataset.care, actionButton); break;
      case "pet-shop": openPetShopModal(); break;
      case "buy-pet-item": buyPetItem(id, actionButton); break;
      case "rename-pet": openRenamePet(); break;
      case "pet-stage": openPetStage(actionButton.dataset.stage); break;
      case "zodiac-detail": openZodiacModal(id); break;
      case "zodiac": {
        const z = currentZodiac();
        if (z) openZodiacModal(z.id);
        else { closeModal(); openEditModal(); }
        break;
      }
      case "reward": claimReward(id, actionButton); break;
      case "compose": openComposeModal(); break;
      case "compose-topic": {
        const area = $("#composeText");
        if (area) { area.value = `${area.value.trim()} ${actionButton.textContent.trim()}`.trim(); area.focus(); }
        break;
      }
      case "like-post": likePost(id); break;
      case "post-comment": openPostComment(id); break;
      case "post-menu": showToast("更多功能还在通厕所，先试试点赞。", "🚽"); break;
      case "share-post": sharePost(id); break;
      case "refresh-tip": showToast(DATA.mood.homeTips[Math.floor(Math.random() * DATA.mood.homeTips.length)], "💡", 3200); break;
      case "forgot": showToast("找回暗号还在通厕所，先用游客通道吧。", "🔑"); break;
      default: break;
    }
  }

  function handleTaskAction(id, target) {
    if (target === "checkin") openCheckinModal();
    else if (target === "go-map") { closeModal(); switchTab("map"); }
    else if (target === "invite") openInviteModal();
  }

  async function copyInvite() {
    const text = `我在奶蛙寻厕 Lv.${profile().level.level}「${profile().level.title}」了。邀请码 ${DATA.app.invitationCode}，下一个前湖坑位见。`;
    const ok = await copyText(text);
    try {
      const response = await API.share();
      applyResponse(response, { toast: false });
      showToast(ok ? "邀请码已复制，分享任务进度 +1。" : "复制失败，手动记一下邀请码。", "🧻");
    } catch (error) { handleError(error); }
  }

  function broadcastPaper() {
    const button = $('[data-action="broadcast-paper"]', els.modal);
    if (!button) return;
    button.disabled = true;
    button.innerHTML = `<span class="button-loader-dot"></span><span>广播中…</span>`;
    setTimeout(() => {
      if (!button.isConnected) return;
      button.innerHTML = `${icon("check")} 已广播，等待厕友投递`;
      showToast("广播已发出：附近 3 位厕友正在赶来。", "🧻", 2800);
    }, 850);
  }

  function sharePost(id) {
    const post = profile().posts.find((item) => item.id === id);
    if (!post) return;
    copyText(`${post.user} 在奶蛙寻厕说：${post.text} —— 南昌大学前湖校区`).then((ok) => {
      showToast(ok ? "动态内容已复制。" : "分享失败，截图发过去也算。", "🔗", 2000);
    });
  }

  function bindEvents() {
    $$("[data-auth-tab]").forEach((button) => button.addEventListener("click", () => switchAuthTab(button.dataset.authTab)));
    $$("[data-toggle-password]").forEach((button) => button.addEventListener("click", () => {
      const input = document.getElementById(button.dataset.togglePassword);
      if (!input) return;
      const reveal = input.type === "password";
      input.type = reveal ? "text" : "password";
      button.setAttribute("aria-label", reveal ? "隐藏密码" : "显示密码");
      const use = $("use", button);
      if (use) use.setAttribute("href", reveal ? "#i-eye-off" : "#i-eye");
    }));
    els.loginForm.addEventListener("submit", handleLogin);
    els.registerForm.addEventListener("submit", handleRegister);
    $("#guestButton").addEventListener("click", handleGuest);
    $("#fillDemo").addEventListener("click", () => {
      $("#loginId").value = "shibajun";
      $("#loginPassword").value = "123456";
      showToast("体验账号已填好，点「进去拉」即可。", "🧻", 1600);
    });
    $("#retryConnection").addEventListener("click", () => {
      els.offline.hidden = true;
      showBoot();
      checkSession();
    });
    $("#registerBirthday").addEventListener("change", (event) => {
      const z = zodiacFromBirthday(event.target.value);
      const preview = $("#zodiacPreview");
      if (!z) { preview.hidden = true; return; }
      preview.hidden = false;
      $("#zodiacPreviewImg").src = z.image;
      $("#zodiacPreviewName").textContent = `${z.name} · ${z.chen}`;
      $("#zodiacPreviewText").textContent = z.trait;
      $("#zodiacPreviewChen").textContent = z.chen.slice(-1);
    });
    [$("#loginId"), $("#loginPassword"), $("#registerName"), $("#registerPassword")].forEach((input) => {
      if (!input) return;
      input.addEventListener("focus", () => els.login.classList.add("is-typing"));
      input.addEventListener("blur", () => els.login.classList.remove("is-typing"));
    });

    els.app.addEventListener("click", (event) => {
      const tablink = event.target.closest("[data-tablink]");
      if (tablink) { switchTab(tablink.dataset.tablink); return; }
      const tab = event.target.closest("[data-tab]");
      if (tab) { switchTab(tab.dataset.tab); return; }
      actionHandler(event);
    });
    els.modal.addEventListener("click", (event) => {
      if (event.target === els.modal) { closeModal(); return; }
      const tablink = event.target.closest("[data-tablink]");
      if (tablink) { closeModal(); switchTab(tablink.dataset.tablink); return; }
      actionHandler(event);
    });
    els.modal.addEventListener("input", (event) => {
      if (event.target.id === "editBirthday") updateEditZodiac();
    });
    els.modal.addEventListener("submit", (event) => {
      event.preventDefault();
      if (event.target.id === "checkinForm") submitCheckin(event.target);
      else if (event.target.id === "editProfileForm") submitProfile(event.target);
      else if (event.target.id === "composeForm") submitCompose(event.target);
      else if (event.target.id === "renamePetForm") submitRenamePet(event.target);
    });
    els.app.addEventListener("input", (event) => {
      if (event.target.id === "mapSearch") filterMapDom();
      if (event.target.id === "urgencyRange") {
        state.urgency = Number(event.target.value);
        const info = urgencyLabel(state.urgency);
        $("#urgencyLabel").textContent = info.label;
        $("#urgencyNote").textContent = `${info.note}。奶蛙会优先推荐 ${profile().closestToilet.landmark} 的 ${profile().closestToilet.name}。`;
        $(".urgency-card__emoji").textContent = info.emoji;
      }
    });
    document.addEventListener("contextmenu", (event) => {
      if (!event.target.closest("input, textarea, .selectable")) event.preventDefault();
    });
    document.addEventListener("dragstart", (event) => {
      if (event.target.closest("img")) event.preventDefault();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !els.modal.hidden) closeModal();
      if (event.key === "Tab" && !els.modal.hidden) {
        const focusables = $$('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex="0"]', els.modal);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
  }

  async function init() {
    try {
      if (localStorage.getItem(LARGE_KEY) === "1") setLargeMode(true);
      applyTheme(localStorage.getItem(THEME_KEY) || "butter");
    } catch (error) {
      applyTheme("butter");
    }
    $("#registerAccount").value = `naiwa_${Math.floor(1000 + Math.random() * 9000)}`;
    bindEvents();
    if (location.protocol === "file:") {
      showOffline("当前是 file:// 协议，请通过 start.bat 启动 Go 服务。");
      return;
    }
    await checkSession();
    setTimeout(hideBoot, 700);
  }

  window.NAIWA_APP = {
    get profile() { return state.profile; },
    api: API,
    data: DATA,
    toast: showToast,
    switchTab,
    openModal,
    closeModal,
    bondFor,
    avatarFor,
    async refresh() {
      try {
        const response = await API.me();
        if (response.profile) {
          setProfile(response.profile);
          renderAll({ preserveScroll: true });
        }
        return response.profile;
      } catch (error) {
        handleError(error);
        return null;
      }
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
