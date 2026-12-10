import type {
  Action,
  CheckinInput,
  MeResponse,
  Profile,
  RegisterInput,
  SessionResponse,
  ToiletsResponse,
  ZodiacsResponse,
} from "./types";

const BASE = "/api";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const init: RequestInit = {
    method: options.method ?? "GET",
    credentials: "same-origin",
    headers: {},
  };
  if (options.body !== undefined) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(BASE + path, init);
  } catch {
    throw new ApiError(0, "连不上奶蛙后端。请确认 Go 服务已启动（go run ./cmd/server）。");
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }
  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : `请求失败（${response.status}）`;
    throw new ApiError(response.status, message);
  }
  return payload as T;
}

export const api = {
  session: () => request<SessionResponse>("/session"),
  login: (account: string, password: string) =>
    request<Action>("/auth/login", { method: "POST", body: { account, password } }),
  register: (input: RegisterInput) => request<Action>("/auth/register", { method: "POST", body: input }),
  guest: () => request<Action>("/auth/guest", { method: "POST", body: {} }),
  logout: () => request<{ ok: boolean }>("/auth/logout", { method: "POST", body: {} }),
  me: () => request<MeResponse>("/me"),
  updateMe: (payload: Partial<Pick<Profile["user"], "name" | "signature" | "birthday" | "college">>) =>
    request<Action>("/me", {
      method: "PATCH",
      body: {
        nickname: payload.name,
        signature: payload.signature,
        birthday: payload.birthday,
        college: payload.college,
      },
    }),
  setAvatar: (avatarId: string) => request<Action>("/me/avatar", { method: "PATCH", body: { avatarId } }),
  checkin: (payload: CheckinInput) => request<Action>("/checkins", { method: "POST", body: payload }),
  toggleFavorite: (toiletId: string) =>
    request<Action>("/favorites", { method: "POST", body: { toiletId } }),
  likeReview: (id: string) =>
    request<Action>(`/reviews/${encodeURIComponent(id)}/like`, { method: "POST", body: {} }),
  claimTask: (id: string) =>
    request<Action>(`/tasks/${encodeURIComponent(id)}/claim`, { method: "POST", body: {} }),
  navigation: (toiletId: string) =>
    request<Action>("/navigation", { method: "POST", body: { toiletId } }),
  share: () => request<Action>("/share", { method: "POST", body: {} }),
  claimReward: (id: number) =>
    request<Action>(`/rewards/${encodeURIComponent(String(id))}/claim`, { method: "POST", body: {} }),
  petCare: (action: string) =>
    request<Action>("/pet/care", { method: "POST", body: { action } }),
  petShop: (item: string) => request<Action>("/pet/shop", { method: "POST", body: { item } }),
  renamePet: (name: string) => request<Action>("/pet", { method: "PATCH", body: { name } }),
  createPost: (text: string) => request<Action>("/posts", { method: "POST", body: { text } }),
  likePost: (id: string) =>
    request<Action>(`/posts/${encodeURIComponent(id)}/like`, { method: "POST", body: {} }),
  toilets: () => request<ToiletsResponse>("/toilets"),
  zodiacs: () => request<ZodiacsResponse>("/zodiacs"),
};
