import { THEMES } from "../../shared/data/catalog";
import { useModalStore } from "../../shared/stores/modal";
import { useSessionStore } from "../../shared/stores/session";
import { toast } from "../../shared/stores/toast";
import { useUIStore } from "../../shared/stores/ui";
import { Icon, Sheet } from "../../shared/ui/primitives";

export function SettingsModal() {
  const profile = useSessionStore((state) => state.profile);
  const logout = useSessionStore((state) => state.logout);
  const open = useModalStore((state) => state.open);
  const close = useModalStore((state) => state.close);
  const theme = useUIStore((state) => state.theme);
  const setTheme = useUIStore((state) => state.setTheme);
  const largeMode = useUIStore((state) => state.largeMode);
  const setLargeMode = useUIStore((state) => state.setLargeMode);

  if (!profile) return null;

  const doLogout = async () => {
    await logout();
    close();
    toast("已退出登录。Go 数据还在，奶蛙等你回来。", "🐸", 2500);
  };

  return (
    <Sheet title="设置" subtitle="Gin 后端会记住你，浏览器只记住主题和大字模式。">
      <div className="settings-list">
        <button className="settings-row" type="button" onClick={() => open("editProfile")}>
          <span className="settings-row__icon">🪪</span>
          <span className="settings-row__copy">
            <strong>编辑个人资料</strong>
            <span>昵称、生日、学院、签名与头像</span>
          </span>
          <span className="settings-row__value">@{profile.user.handle}</span>
          <Icon name="chevron-right" />
        </button>
        <button
          className="settings-row"
          type="button"
          onClick={() => {
            setLargeMode(!largeMode);
            toast(largeMode ? "大字模式已关闭。" : "大字模式已开启。", "🔎", 1600);
          }}
        >
          <span className="settings-row__icon">🔎</span>
          <span className="settings-row__copy">
            <strong>大字模式</strong>
            <span>放大关键文字，给夜里看不清的自己</span>
          </span>
          <span className="settings-row__value">{largeMode ? "已开启" : "关闭"}</span>
          <Icon name="chevron-right" />
        </button>
        <button className="settings-row" type="button" onClick={() => open("about")}>
          <span className="settings-row__icon">🐞</span>
          <span className="settings-row__copy">
            <strong>关于奶蛙寻厕 v2</strong>
            <span>Gin 服务 {profile.meta.version} · 数据持久化</span>
          </span>
          <Icon name="chevron-right" />
        </button>
        <button className="settings-row" type="button" onClick={() => open("apiInfo")}>
          <span className="settings-row__icon">🛠️</span>
          <span className="settings-row__copy">
            <strong>团队接口状态</strong>
            <span>用户 / 厕所 / 评分 / 宠物 API</span>
          </span>
          <span className="settings-row__value">Gin</span>
          <Icon name="chevron-right" />
        </button>
      </div>

      <div className="theme-section">
        <div className="section-heading" style={{ marginBottom: 5 }}>
          <div>
            <h2 style={{ fontSize: 12 }}>主题</h2>
            <p>同一个奶蛙，三种前湖颜色。</p>
          </div>
          <span className="count-stamp">THEME</span>
        </div>
        <div className="theme-picker">
          {THEMES.map((item) => (
            <button
              className={`theme-choice ${theme === item.id ? "is-active" : ""}`}
              type="button"
              key={item.id}
              onClick={() => {
                setTheme(item.id);
                toast(`已切换到「${item.name}」主题。`, "🎨", 1800);
              }}
            >
              <span className="theme-choice__swatch" style={{ ["--swatch" as string]: item.swatch }} />
              <strong>{item.name}</strong>
              <small>{item.note}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="account-facts">
        <span>{profile.user.account}</span>
        <span>{profile.user.college || "未填学院"}</span>
        <span>{profile.user.birthday || "未填生日"}</span>
      </div>
      <div className="modal-actions">
        <button className="ghost-button" type="button" onClick={close}>
          关闭
        </button>
        <button className="primary-button" type="button" onClick={() => void doLogout()}>
          退出登录 <Icon name="arrow-right" />
        </button>
      </div>
      <p className="badge-tip">
        账号数据存储于 Go 服务的 data/naiwa.json（原子写入 + .bak 备份）；密码使用 PBKDF2-HMAC-SHA256 加盐哈希。
      </p>
    </Sheet>
  );
}
