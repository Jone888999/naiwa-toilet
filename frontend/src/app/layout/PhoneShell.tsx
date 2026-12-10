import type { ReactNode } from "react";

import { useSessionStore } from "../../shared/stores/session";
import { SpinnerBlock } from "../../features/shared/feedback";
import { Button } from "../../features/shared/Button";

export function PhoneShell({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="site-atmosphere" aria-hidden="true">
        <span className="atmosphere-word">奶蛙寻厕</span>
        <div className="atmosphere-sticker atmosphere-sticker--left">
          <span className="mini-tape">CAMPUS ONLY</span>
          <strong>NO.01</strong>
          <span>有味道的社交实验</span>
        </div>
        <div className="atmosphere-sticker atmosphere-sticker--right">
          <span className="mini-tape">紧急通知</span>
          <strong>别憋了</strong>
          <span>奶蛙说：先找坑，再谈理想。</span>
        </div>
        <div className="atmosphere-doodle">↘</div>
      </div>

      <div className="scene">
        <aside className="pc-float pc-float--left" aria-hidden="true">
          <span className="pc-float__caption">今日值班 · 奶蛙</span>
          <img src="/assets/images/mascot-peace.webp" alt="" />
          <span className="pc-float__note">“有问题，先坐下说。”</span>
        </aside>

        <div className="phone-shell" id="phoneShell">
          <div className="phone-camera" aria-hidden="true" />
          <div className="statusbar" aria-hidden="true">
            <span className="statusbar__time">9:41</span>
            <div className="statusbar__right">
              <span className="signal">
                <i /><i /><i /><i />
              </span>
              <span className="wifi" />
              <span className="battery">
                <i />
              </span>
            </div>
          </div>
          <div className="screen" id="screen">
            {children}
          </div>
        </div>

        <aside className="pc-float pc-float--right" aria-hidden="true">
          <div className="desktop-receipt">
            <span className="receipt-kicker">NAIWA DAILY</span>
            <strong>
              拉屎不积极
              <br />
              思想有问题
            </strong>
            <span className="receipt-line" />
            <span>今日宜：找个有窗的坑位</span>
            <span>今日忌：在群里问“谁有纸”</span>
            <b># 奶蛙保佑 #</b>
          </div>
          <img className="desktop-poop" src="/assets/images/milk-poop-king.webp" alt="" />
        </aside>
      </div>
    </>
  );
}

export function BootScreen() {
  return (
    <div className="boot-loader" aria-hidden="true">
      <img src="/assets/gifs/frog-idle.webp" alt="" />
      <span>正在连接奶蛙服务…</span>
    </div>
  );
}

export function OfflinePanel({ message, retry }: { message: string; retry: () => void }) {
  return (
    <section className="view offline-panel is-active" aria-label="后端连接失败">
      <div className="offline-card">
        <span className="offline-code">GO SERVER OFFLINE</span>
        <img src="/assets/images/mascot-shy.webp" alt="有点不好意思的奶蛙" />
        <h1>
          奶蛙找不到
          <br />
          自己的后端了。
        </h1>
        <p>
          当前页面需要 Go 服务提供登录、坑位亲密度、便便币和数据库。先启动后端，再点下面的按钮：
        </p>
        <pre>
          <code>go run ./cmd/server</code>
        </pre>
        <p className="offline-note">
          {message || "启动后访问 http://127.0.0.1:8090。开发时也可以前端 npm run dev，由 Vite 代理 /api。"}
        </p>
        <Button className="primary-button" onClick={retry} icon="refresh">
          重新连接
        </Button>
      </div>
    </section>
  );
}

export function LoadingScreen() {
  return (
    <div className="view app-view is-active">
      <SpinnerBlock />
    </div>
  );
}

/** Small wrapper so the app shell never renders without a profile. */
export function useSessionStatus() {
  const status = useSessionStore((state) => state.status);
  return status;
}
