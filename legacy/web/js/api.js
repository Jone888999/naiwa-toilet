/* 奶蛙寻厕 v2 · Go API client */
(function () {
  const BASE = "/api";

  class ApiError extends Error {
    constructor(status, message) {
      super(message);
      this.name = "ApiError";
      this.status = status;
    }
  }

  async function request(path, options = {}) {
    const init = {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options
    };
    if (options.body && typeof options.body !== "string") {
      init.body = JSON.stringify(options.body);
    }
    let response;
    try {
      response = await fetch(BASE + path, init);
    } catch (error) {
      throw new ApiError(0, "连不上 Go 后端。请双击 start.bat，或运行 go run ./cmd/server");
    }
    const text = await response.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch (error) { data = null; }
    }
    if (!response.ok) {
      throw new ApiError(response.status, (data && data.error) || `请求失败（${response.status}）`);
    }
    return data;
  }

  window.NAIWA_API = {
    ApiError,
    session: () => request("/session"),
    login: (account, password) => request("/auth/login", { method: "POST", body: { account, password } }),
    register: (payload) => request("/auth/register", { method: "POST", body: payload }),
    guest: () => request("/auth/guest", { method: "POST", body: {} }),
    logout: () => request("/auth/logout", { method: "POST", body: {} }),
    me: () => request("/me"),
    updateMe: (payload) => request("/me", { method: "PATCH", body: payload }),
    setAvatar: (avatarId) => request("/me/avatar", { method: "PATCH", body: { avatarId } }),
    checkin: (payload) => request("/checkins", { method: "POST", body: payload }),
    toggleFavorite: (toiletId) => request("/favorites", { method: "POST", body: { toiletId } }),
    likeReview: (id) => request(`/reviews/${encodeURIComponent(id)}/like`, { method: "POST", body: {} }),
    claimTask: (id) => request(`/tasks/${encodeURIComponent(id)}/claim`, { method: "POST", body: {} }),
    navigation: (toiletId) => request("/navigation", { method: "POST", body: { toiletId } }),
    share: () => request("/share", { method: "POST", body: {} }),
    claimReward: (id) => request(`/rewards/${encodeURIComponent(id)}/claim`, { method: "POST", body: {} }),
    petCare: (action) => request("/pet/care", { method: "POST", body: { action } }),
    petShop: (item) => request("/pet/shop", { method: "POST", body: { item } }),
    renamePet: (name) => request("/pet", { method: "PATCH", body: { name } }),
    createPost: (text) => request("/posts", { method: "POST", body: { text } }),
    likePost: (id) => request(`/posts/${encodeURIComponent(id)}/like`, { method: "POST", body: {} }),
    toilets: () => request("/toilets"),
    zodiacs: () => request("/zodiacs")
  };
})();
