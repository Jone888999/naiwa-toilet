import { useEffect, useRef } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import { Icon } from "../shared/ui/primitives";
import { cn } from "../shared/lib/format";
import { useModalStore } from "../shared/stores/modal";
import { useSessionStore } from "../shared/stores/session";

const NAV = [
  { path: "/today", label: "今日", icon: "sun" },
  { path: "/circle", label: "圈子", icon: "beans" },
  { path: "/life", label: "生活", icon: "bag" },
  { path: "/map", label: "地图", icon: "map" },
  { path: "/me", label: "我的", icon: "user" },
] as const;

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const open = useModalStore((state) => state.open);
  const scrollRef = useRef<HTMLElement | null>(null);
  const offline = useSessionStore((state) => state.offline);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <section className="view app-view is-active" aria-label="奶蛙寻厕应用">
      <header className="app-topbar">
        <div className="app-brand">
          <img src="/assets/app-icon.png" alt="" width="30" height="30" />
          <div>
            <strong>奶蛙寻厕</strong>
            <span>NCU · 前湖校区</span>
          </div>
        </div>
        <div className="topbar-actions">
          {offline ? (
            <span className="count-stamp" title="后端离线，正在展示本地缓存">
              离线
            </span>
          ) : null}
          <button className="round-button" type="button" aria-label="查看通知" onClick={() => open("notifications")}>
            <Icon name="bell" />
            <span className="notification-dot" />
          </button>
          <button className="round-button" type="button" aria-label="设置" onClick={() => open("settings")}>
            <Icon name="settings" />
          </button>
        </div>
      </header>

      <main className="app-scroll" id="appScroll" tabIndex={-1} ref={scrollRef}>
        <Outlet />
      </main>

      <nav className="tabbar" aria-label="主导航">
        {NAV.map((item) => {
          const active = location.pathname === item.path;
          return (
            <button
              key={item.path}
              className={cn("tabbar__item", active && "is-active")}
              type="button"
              aria-label={item.label}
              aria-current={active ? "page" : "false"}
              onClick={() => navigate(item.path)}
            >
              <span className="tabbar__icon">
                <Icon name={item.icon} />
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </section>
  );
}
