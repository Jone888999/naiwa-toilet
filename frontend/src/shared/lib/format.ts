import { MOOD, type UrgencyLevel } from "../data/catalog";

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

/** Server-provided asset paths are relative ("assets/..."); routes are not. */
export function assetUrl(path: string | undefined | null): string {
  if (!path) return "";
  if (/^(https?:)?\/\//.test(path) || path.startsWith("data:")) return path;
  return path.startsWith("/") ? path : `/${path}`;
}

export function formatNumber(value: number | undefined | null): string {
  return Number(value || 0).toLocaleString("zh-CN");
}

export function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function todayCN() {
  const d = new Date();
  return {
    monthDay: `${pad(d.getMonth() + 1)}.${pad(d.getDate())}`,
    weekday: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][d.getDay()],
    full: `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`,
  };
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "凌晨好";
  if (h < 11) return "早上好";
  if (h < 14) return "中午好";
  if (h < 18) return "下午好";
  return "晚上好";
}

export function urgencyLabel(value: number): UrgencyLevel {
  return MOOD.urgencyLevels.find((item) => value <= item.max) ?? MOOD.urgencyLevels[MOOD.urgencyLevels.length - 1];
}

export function walkingMinutes(distance: number): number {
  return Math.max(1, Math.ceil(distance / 70));
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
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
  } catch {
    return false;
  }
}
