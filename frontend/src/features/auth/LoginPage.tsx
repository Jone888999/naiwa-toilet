import { useMemo, useState } from "react";

import { ApiError } from "../../shared/api/client";
import { zodiacFromBirthday } from "../../shared/lib/zodiac";
import { cn } from "../../shared/lib/format";
import { useModalStore } from "../../shared/stores/modal";
import { useSessionStore } from "../../shared/stores/session";
import { toast } from "../../shared/stores/toast";
import { Icon } from "../../shared/ui/primitives";

type AuthTab = "login" | "register";

function randomAccount(): string {
  return `naiwa_${Math.floor(1000 + Math.random() * 9000)}`;
}

export function LoginPage() {
  const login = useSessionStore((state) => state.login);
  const register = useSessionStore((state) => state.register);
  const guest = useSessionStore((state) => state.guest);
  const openModal = useModalStore((state) => state.open);

  const [tab, setTab] = useState<AuthTab>("login");
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState<"login" | "register" | "guest" | null>(null);
  const [loginError, setLoginError] = useState("");
  const [registerError, setRegisterError] = useState("");

  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [nickname, setNickname] = useState("");
  const [regAccount, setRegAccount] = useState(randomAccount);
  const [regPassword, setRegPassword] = useState("");
  const [birthday, setBirthday] = useState("");
  const [college, setCollege] = useState("");
  const [agree, setAgree] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);

  const zodiac = useMemo(() => zodiacFromBirthday(birthday), [birthday]);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoginError("");
    if (!account.trim()) {
      setLoginError("先留个名号，奶蛙才知道你是谁。");
      return;
    }
    if (password.length < 6) {
      setLoginError("暗号至少 6 位，别拿 123 糊弄奶蛙。");
      return;
    }
    setBusy("login");
    try {
      const message = await login(account.trim(), password);
      toast(message, "🐸");
    } catch (error) {
      if (error instanceof ApiError) {
        setLoginError(error.message);
        if (error.status === 0) toast(error.message, "⚠️", 3200);
      } else {
        setLoginError("登录失败，请稍后再试。");
      }
    } finally {
      setBusy(null);
    }
  };

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    setRegisterError("");
    if (nickname.trim().length < 2 || nickname.trim().length > 12) {
      setRegisterError("昵称要 2–12 个字。");
      return;
    }
    if (!regAccount.trim() || regAccount.trim().length < 2 || /[\s/\\]/.test(regAccount)) {
      setRegisterError("登录 ID 要 2–24 个字符，不能有空格或斜杠。");
      return;
    }
    if (regPassword.length < 6) {
      setRegisterError("暗号至少 6 位。");
      return;
    }
    if (!birthday) {
      setRegisterError("填上生日，才能领取生肖奶蛙。");
      return;
    }
    if (!agree) {
      setRegisterError("先同意《厕友公约》，奶蛙才敢放你进去。");
      return;
    }
    setBusy("register");
    try {
      await register({
        nickname: nickname.trim(),
        account: regAccount.trim(),
        password: regPassword,
        birthday,
        college: college.trim(),
      });
      toast("注册成功，新人礼包 +100 头衔分", "🎁", 2600);
      window.setTimeout(() => openModal("welcome"), 420);
    } catch (error) {
      if (error instanceof ApiError) {
        setRegisterError(error.message);
        if (error.status === 0) toast(error.message, "⚠️", 3200);
      } else {
        setRegisterError("注册失败，请稍后再试。");
      }
    } finally {
      setBusy(null);
    }
  };

  const handleGuest = async () => {
    setBusy("guest");
    try {
      const message = await guest();
      toast(message, "🐸");
    } catch (error) {
      toast(error instanceof Error ? error.message : "游客通道堵塞", "⚠️");
    } finally {
      setBusy(null);
    }
  };

  const fillDemo = () => {
    setAccount("shibajun");
    setPassword("123456");
    toast("体验账号已填好，点「进去拉」即可。", "🧻", 1600);
  };

  return (
    <section className="view login-view is-active" aria-label="登录与注册">
      <div className="login-scroll">
        <header className="login-brand">
          <div className="brand-lockup">
            <img className="brand-mark" src="/assets/app-icon.png" alt="" />
            <div>
              <strong>奶蛙寻厕</strong>
              <span>NCU · QIANHU CAMPUS</span>
            </div>
          </div>
          <span className="lab-badge">
            NCU·前湖 <i />
          </span>
        </header>

        <div className={cn("login-hero", typing && "is-typing")}>
          <span className="scribble-label scribble-label--top">“憋着，也是一种修行。”</span>
          <div className="login-hero__halo" />
          <span className="login-hero__sun" aria-hidden="true" />
          <img className="login-frog" src="/assets/images/mascot-wave.webp" alt="向你招手的奶蛙" />
          <span className="login-hero__shadow" aria-hidden="true" />
          <div className="live-pill">
            <span />
            奶蛙在线
          </div>
          <span className="login-hero__stamp">
            寻厕
            <br />
            许可证
          </span>
        </div>

        <div className="login-card">
          <div className="auth-heading">
            <span className="eyebrow">
              {tab === "register" ? "NEW FRIEND · 先领一卷纸" : "WELCOME BACK · 前湖见"}
            </span>
            <h1>{tab === "register" ? "新厕友，报个到" : "欢迎回来，厕友"}</h1>
            <p>
              {tab === "register"
                ? "填上生日，领取你的本命生肖奶蛙。"
                : "登录后，奶蛙替你记住前湖的每一个坑位。"}
            </p>
          </div>

          <div className={cn("auth-tabs", tab === "register" && "is-register")} role="tablist" aria-label="账号入口">
            <button
              className={cn("auth-tab", tab === "login" && "is-active")}
              type="button"
              role="tab"
              aria-selected={tab === "login"}
              onClick={() => {
                setTab("login");
                setRegisterError("");
              }}
            >
              登录
            </button>
            <button
              className={cn("auth-tab", tab === "register" && "is-active")}
              type="button"
              role="tab"
              aria-selected={tab === "register"}
              onClick={() => {
                setTab("register");
                setLoginError("");
              }}
            >
              注册
            </button>
            <span className="auth-tab__ink" aria-hidden="true" />
          </div>

          <div
            className={cn("auth-panel", tab === "login" && "is-active")}
            hidden={tab !== "login"}
            id="loginPanel"
            role="tabpanel"
            aria-labelledby="loginTab"
          >
            <form id="loginForm" onSubmit={handleLogin} noValidate>
              <label className="field" htmlFor="loginId">
                <span className="field__label">厕友 ID / 手机号</span>
                <span className="field__box">
                  <Icon name="user" />
                  <input
                    id="loginId"
                    name="loginId"
                    type="text"
                    autoComplete="username"
                    placeholder="例如：shibajun"
                    value={account}
                    onFocus={() => setTyping(true)}
                    onBlur={() => setTyping(false)}
                    onChange={(event) => setAccount(event.target.value)}
                  />
                  <span className="field__sticker">ID</span>
                </span>
              </label>
              <label className="field" htmlFor="loginPassword">
                <span className="field__label">
                  暗号 <em>（密码）</em>
                </span>
                <span className="field__box">
                  <Icon name="lock" />
                  <input
                    id="loginPassword"
                    name="loginPassword"
                    type={showLoginPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="请输入 6 位以上暗号"
                    value={password}
                    onFocus={() => setTyping(true)}
                    onBlur={() => setTyping(false)}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <button
                    className="icon-button field__eye"
                    type="button"
                    aria-label={showLoginPassword ? "隐藏密码" : "显示密码"}
                    onClick={() => setShowLoginPassword((value) => !value)}
                  >
                    <Icon name={showLoginPassword ? "eye-off" : "eye"} />
                  </button>
                </span>
              </label>
              <div className="form-meta">
                <label className="checkline">
                  <input type="checkbox" defaultChecked />
                  <span className="checkline__box">
                    <Icon name="check" />
                  </span>
                  <span>7 天内免登录</span>
                </label>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => toast("找回暗号还在通厕所，先用游客通道吧。", "🔑")}
                >
                  忘了暗号？
                </button>
              </div>
              <p className="form-error" role="alert" aria-live="polite">
                {loginError}
              </p>
              <button className="primary-button primary-button--login" type="submit" disabled={busy !== null}>
                {busy === "login" ? <span className="button-loader-dot" aria-hidden="true" /> : null}
                <span>进去拉！</span>
                <Icon name="arrow-right" />
                <span className="button-spark" aria-hidden="true">
                  ✦
                </span>
              </button>
            </form>
            <div className="or-rule">
              <span>或</span>
            </div>
            <button className="ghost-button" type="button" onClick={handleGuest} disabled={busy !== null}>
              <img src="/assets/images/milk-poop.webp" alt="" width="26" height="26" />
              <span>{busy === "guest" ? "正在开游客通道…" : "游客通道 · 不注册先拉"}</span>
              <Icon name="arrow-up-right" />
            </button>
            <p className="demo-hint">
              体验账号{" "}
              <button type="button" className="inline-code" onClick={fillDemo}>
                shibajun / 123456
              </button>
              ，也可直接游客进入。
            </p>
          </div>

          <div
            className={cn("auth-panel", tab === "register" && "is-active")}
            hidden={tab !== "register"}
            id="registerPanel"
            role="tabpanel"
            aria-labelledby="registerTab"
          >
            <form id="registerForm" onSubmit={handleRegister} noValidate>
              <div className="field-grid">
                <label className="field" htmlFor="registerName">
                  <span className="field__label">厕友昵称</span>
                  <span className="field__box">
                    <Icon name="user" />
                    <input
                      id="registerName"
                      type="text"
                      autoComplete="nickname"
                      placeholder="比如：拉屎大王"
                      value={nickname}
                      onChange={(event) => setNickname(event.target.value)}
                    />
                  </span>
                </label>
                <label className="field" htmlFor="registerAccount">
                  <span className="field__label">
                    登录 ID <em>（唯一）</em>
                  </span>
                  <span className="field__box">
                    <Icon name="ticket" />
                    <input
                      id="registerAccount"
                      type="text"
                      autoComplete="username"
                      placeholder="naiwa_2005"
                      value={regAccount}
                      onChange={(event) => setRegAccount(event.target.value)}
                    />
                  </span>
                </label>
              </div>
              <div className="field-grid">
                <label className="field" htmlFor="registerBirthday">
                  <span className="field__label">
                    生日 <em>（解锁生肖奶蛙）</em>
                  </span>
                  <span className="field__box">
                    <Icon name="calendar" />
                    <input
                      id="registerBirthday"
                      type="date"
                      autoComplete="bday"
                      value={birthday}
                      onChange={(event) => setBirthday(event.target.value)}
                    />
                  </span>
                </label>
                <label className="field" htmlFor="registerCollege">
                  <span className="field__label">
                    学院 <em>（选填）</em>
                  </span>
                  <span className="field__box">
                    <Icon name="flag" />
                    <input
                      id="registerCollege"
                      type="text"
                      autoComplete="organization"
                      placeholder="比如：信息工程学院"
                      value={college}
                      onChange={(event) => setCollege(event.target.value)}
                    />
                  </span>
                </label>
              </div>

              <div className="zodiac-preview" hidden={!zodiac} aria-live="polite">
                <span className="zodiac-preview__art">
                  {zodiac ? <img src={`/${zodiac.image}`} alt={`${zodiac.chen}生肖奶蛙`} /> : null}
                </span>
                <div>
                  <span className="eyebrow">YOUR ZODIAC NAIWA</span>
                  <strong>{zodiac ? `${zodiac.name} · ${zodiac.chen}` : "等待生日"}</strong>
                  <p>{zodiac ? zodiac.trait : "填上生日，奶蛙会变成你的生肖形态。"}</p>
                </div>
                <span className="zodiac-preview__stamp">{zodiac ? zodiac.chen.slice(-1) : "?"}</span>
              </div>

              <label className="field" htmlFor="registerPassword">
                <span className="field__label">设置暗号</span>
                <span className="field__box">
                  <Icon name="lock" />
                  <input
                    id="registerPassword"
                    type={showRegPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="至少 6 位，别用 123456"
                    value={regPassword}
                    onChange={(event) => setRegPassword(event.target.value)}
                  />
                  <button
                    className="icon-button field__eye"
                    type="button"
                    aria-label={showRegPassword ? "隐藏密码" : "显示密码"}
                    onClick={() => setShowRegPassword((value) => !value)}
                  >
                    <Icon name={showRegPassword ? "eye-off" : "eye"} />
                  </button>
                </span>
              </label>
              <label className="checkline checkline--terms">
                <input type="checkbox" checked={agree} onChange={(event) => setAgree(event.target.checked)} />
                <span className="checkline__box">
                  <Icon name="check" />
                </span>
                <span>我已阅读并同意《厕友公约》与《不臭承诺》</span>
              </label>
              <p className="form-error" role="alert" aria-live="polite">
                {registerError}
              </p>
              <button className="primary-button primary-button--login" type="submit" disabled={busy !== null}>
                {busy === "register" ? <span className="button-loader-dot" aria-hidden="true" /> : null}
                <span>注册并领纸</span>
                <Icon name="arrow-right" />
                <span className="button-spark" aria-hidden="true">
                  ✦
                </span>
              </button>
            </form>
            <p className="demo-hint">
              注册即送 <strong>100 头衔分</strong>。生日只用于匹配生肖奶蛙，可随时修改。
            </p>
          </div>
        </div>

        <footer className="login-footer">
          <span>本页面已通过「不臭」认证</span>
          <span className="footer-dot">·</span>
          <span>NAIWA LAB © 2026</span>
        </footer>
      </div>
    </section>
  );
}
