import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { api } from "../../shared/api/client";
import { APP, SERVICES_NOTE, VIRTUAL_COMMENTS } from "../../shared/data/catalog";
import { assetUrl, copyText } from "../../shared/lib/format";
import { applyAction } from "../../shared/lib/hooks";
import { useModalStore } from "../../shared/stores/modal";
import { useSessionStore } from "../../shared/stores/session";
import { toast } from "../../shared/stores/toast";
import { useUIStore } from "../../shared/stores/ui";
import { Icon, Sheet } from "../../shared/ui/primitives";
import { avatarFor } from "../shared/cards";

export function ComposeModal() {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!profile) return null;

  const avatar = avatarFor(profile.user.avatarId);

  const addTopic = (topic: string) => {
    setText((current) => `${current.trim()} ${topic}`.trim());
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (text.trim().length < 2) {
      setError("至少写两个字，奶蛙看不懂空气。");
      return;
    }
    setBusy(true);
    try {
      const response = await api.createPost(text.trim());
      applyAction(response, { close: true });
      navigate("/circle");
    } catch (err) {
      setError(err instanceof Error ? err.message : "发布失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title="发一条有味道的动态" subtitle="支持发疯、求助、厕所文学，不支持发定位骗纸。">
      <form onSubmit={submit}>
        <div className="compose-user">
          <span className="composer__avatar">
            <img className={avatar.cutout ? "" : "is-photo"} src={assetUrl(avatar.img)} alt="" />
          </span>
          <div>
            <strong>{profile.user.name}</strong>
            <span>
              将以 Lv.{profile.level.level} {profile.level.title} 的身份发布
            </span>
          </div>
        </div>
        <textarea
          className="modal-textarea"
          maxLength={220}
          placeholder="说点什么… 比如：今天在图书馆二楼发现一个带窗的坑位，阳光洒下来那一刻，我原谅了早八。"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <div className="compose-tips">
          {["# 憋不住文学", "# 厕所文学", "# 风水宝地"].map((topic) => (
            <button type="button" key={topic} onClick={() => addTopic(topic)}>
              {topic}
            </button>
          ))}
          <span>220 字以内</span>
        </div>
        <p className="form-error" role="alert">
          {error}
        </p>
        <div className="modal-actions">
          <button className="ghost-button" type="button" onClick={close}>
            再想想
          </button>
          <button className="primary-button" type="submit" disabled={busy}>
            {busy ? "发布中…" : "发布"} <Icon name="send" />
          </button>
        </div>
      </form>
    </Sheet>
  );
}

export function PostCommentModal({ postId }: { postId: string }) {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const post = profile?.posts.find((item) => item.id === postId);
  if (!post) return null;

  return (
    <Sheet title="评论区" subtitle="目前只有奶蛙值班，它不太会说话。">
      <div className="comment-preview">
        <span className="post-avatar" style={{ background: post.avatarBg }}>
          {post.avatarEmoji}
        </span>
        <div>
          <strong>{post.user}</strong>
          <p>{post.text}</p>
        </div>
      </div>
      <div className="comment-list">
        {VIRTUAL_COMMENTS.map((comment) => (
          <div className="comment-row" key={comment.user}>
            <span className="post-avatar" style={{ background: comment.bg }}>
              {comment.emoji}
            </span>
            <div>
              <strong>{comment.user}</strong>
              <p>{comment.text}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="badge-tip">评论区为演示虚拟数据，真实评论接口预留在 docs/API.md。</p>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          关闭评论区
        </button>
      </div>
    </Sheet>
  );
}

export function NotificationsModal() {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  if (!profile) return null;

  return (
    <Sheet title="奶蛙通知" subtitle={`${profile.notices.length} 条未读 · 都和处理厕所有关`}>
      <div className="notice-list">
        {profile.notices.map((notice) => (
          <div className="notice-card" key={notice.title}>
            <span className="notice-card__icon">{notice.icon}</span>
            <div className="notice-card__copy">
              <strong>{notice.title}</strong>
              <p>{notice.text}</p>
            </div>
            <span className="notice-card__time">{notice.time}</span>
          </div>
        ))}
      </div>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          全部知道了
        </button>
      </div>
    </Sheet>
  );
}

export function InviteModal() {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);

  if (!profile) return null;

  const message = `我在奶蛙寻厕 Lv.${profile.level.level}「${profile.level.title}」了。邀请码 ${APP.invitationCode}，下一个前湖坑位见。`;

  const copyInvite = async () => {
    const ok = await copyText(message);
    try {
      const response = await api.share();
      applyAction(response, { toast: false });
      toast(ok ? "邀请码已复制，分享任务进度 +1。" : "复制失败，手动记一下邀请码。", "🧻");
    } catch (error) {
      toast(error instanceof Error ? error.message : "分享记录失败", "⚠️");
    }
  };

  const shareInvite = async () => {
    let ok = false;
    if (navigator.share) {
      try {
        await navigator.share({ title: "奶蛙寻厕 · 前湖校区", text: message, url: location.href });
        ok = true;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    if (!ok) ok = await copyText(message);
    try {
      const response = await api.share();
      applyAction(response, { toast: false });
      toast(ok ? "分享完成，邀请任务已记录。" : "分享失败，截图发过去也算。", "🧻");
    } catch (error) {
      toast(error instanceof Error ? error.message : "分享记录失败", "⚠️");
    }
  };

  return (
    <Sheet title="邀请一位厕友" subtitle="分享主页，双方各得 15 头衔分（演示版只记录你这一侧任务）">
      <div className="invite-card">
        <div className="invite-card__top">
          <div>
            <h3>有厕所，一起上。</h3>
            <p>把奶蛙主页发给那个总在群里问“谁有纸”的人。</p>
          </div>
          <span className="lab-badge">NCU</span>
        </div>
        <div className="invite-card__code">
          <strong>{APP.invitationCode}</strong>
          <button type="button" onClick={() => void copyInvite()}>
            <Icon name="copy" /> 复制邀请码
          </button>
        </div>
        <img className="invite-card__mascot" src={assetUrl("assets/images/milk-poop.webp")} alt="" aria-hidden="true" />
      </div>
      <div className="modal-actions">
        <button className="ghost-button" type="button" onClick={close}>
          下次一定
        </button>
        <button className="primary-button" type="button" onClick={() => void shareInvite()}>
          分享给厕友 <Icon name="share" />
        </button>
      </div>
      <p className="badge-tip">邀请任务由 Gin API 记录，刷新页面也不会丢。</p>
    </Sheet>
  );
}

export function PaperSosModal() {
  const close = useModalStore((state) => state.close);
  const [sent, setSent] = useState(false);

  return (
    <Sheet title="SOS · 纸巾告急" subtitle="前湖校区 · 500m 内厕友可收到">
      <div className="paper-sos">
        <img src={assetUrl("assets/images/frog-crawl-card.webp")} alt="趴在地上的奶蛙" />
        <div>
          <h3>
            快给我纸！！！
            <br />
            在线等，挺急的。
          </h3>
          <p>
            发送一条匿名广播，附近厕友会收到你的求助。匿名广播不显示真名，只显示“某位正在蹲着的人”。
          </p>
          <span className="paper-sos__code">匿名广播 · 不暴露头像</span>
        </div>
      </div>
      <div className="modal-actions">
        <button className="ghost-button" type="button" onClick={close}>
          我再想想
        </button>
        <button
          className="primary-button"
          type="button"
          disabled={sent}
          onClick={() => {
            setSent(true);
            toast("广播已发出：附近 3 位厕友正在赶来。", "🧻", 2800);
          }}
        >
          {sent ? (
            <>
              <Icon name="check" /> 已广播，等待厕友投递
            </>
          ) : (
            <>
              发起求纸广播 <Icon name="send" />
            </>
          )}
        </button>
      </div>
      <p className="badge-tip">奶蛙提示：真正的厕友情，从递纸开始。收到纸后记得说谢谢。</p>
    </Sheet>
  );
}

export function ServiceModal({ index }: { index: number }) {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const service = profile?.services[index];
  if (!service) return null;

  return (
    <Sheet title={service.title} subtitle="南大家园 · 校园服务">
      <div className="service-modal">
        <span className="service-modal__icon">{service.icon}</span>
        <h3>{service.desc}</h3>
        <p>{SERVICES_NOTE}</p>
        <div className="service-modal__meta">
          <span>接口预留</span>
          <span>由队友接入南大家园</span>
        </div>
      </div>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          知道了
        </button>
      </div>
    </Sheet>
  );
}

export function AboutModal() {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  if (!profile) return null;

  return (
    <Sheet title="关于奶蛙寻厕 v2" subtitle="南昌大学前湖校区 · React + Gin 重构版">
      <div className="about-card">
        <img src={assetUrl("assets/images/frog-sit.webp")} alt="窗边的奶蛙" />
        <p>
          这是一个“认真找厕所、顺便发疯”的校园 H5。用户、坑位亲密度、头衔积分、评价、任务、宠物和社区动态由 Gin
          服务持久化到 data/naiwa.json；前端使用 React + Vite，只把 UI 偏好和只读快照放进 localStorage。
        </p>
        <p>
          校园事实参考南昌大学国际教育学院校园生活页面与官方校园导视；厕所实际位置、开放时间和无障碍情况请以现场为准。
        </p>
        <span>Gin {profile.meta.version} · PBKDF2 · Cookie Session · JSON Store</span>
      </div>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          知道了
        </button>
      </div>
    </Sheet>
  );
}

export function ApiInfoModal() {
  const close = useModalStore((state) => state.close);
  return (
    <Sheet title="团队接口状态" subtitle="给另外两位后端 / 前端同学的合并提示">
      <div className="api-status">
        <div>
          <span>认证 / 用户信息</span>
          <b>GET /api/me · PATCH /api/me</b>
        </div>
        <div>
          <span>厕所设施目录</span>
          <b>GET /api/toilets</b>
        </div>
        <div>
          <span>打分 / 评价</span>
          <b>POST /api/checkins · POST /api/reviews/:id/like</b>
        </div>
        <div>
          <span>坑位亲密度 / 任务</span>
          <b>GET /api/me · POST /api/tasks/:id/claim</b>
        </div>
        <div>
          <span>宠物养成 / 小卖部</span>
          <b>POST /api/pet/care · POST /api/pet/shop</b>
        </div>
        <div>
          <span>社区动态</span>
          <b>POST /api/posts</b>
        </div>
      </div>
      <p className="badge-tip">
        完整字段见项目 docs/API.md。队友的楼层、无障碍、图片导航、坑位数量可以继续扩展 Toilet 模型；前端地图读取的是同一个接口。
      </p>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          收到
        </button>
      </div>
    </Sheet>
  );
}

export function RoutePreviewModal({ toiletId }: { toiletId: string }) {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const open = useModalStore((state) => state.open);
  const toilet = profile?.toilets.find((item) => item.id === toiletId) ?? profile?.closestToilet;
  if (!toilet) return null;

  return (
    <Sheet title="图片导航 · 预览" subtitle={`${toilet.name} · ${toilet.distance}m`}>
      <div className="route-preview">
        <img src={assetUrl("assets/images/frog-point-card.webp")} alt="奶蛙指路" />
        <div className="route-preview__path">
          <span>你</span>
          <i />
          <b>{toilet.distance}m</b>
          <i />
          <span>🚽</span>
        </div>
        <p>{toilet.notes}</p>
        <div className="route-preview__facts">
          <span>
            {toilet.building} {toilet.floor}
          </span>
          <span>{toilet.stalls} 个坑位</span>
          <span>{toilet.openHours}</span>
        </div>
      </div>
      <div className="modal-actions">
        <button className="ghost-button" type="button" onClick={close}>
          先看看
        </button>
        <button className="primary-button" type="button" onClick={() => open("checkin", { toiletId: toilet.id })}>
          开始打卡 <Icon name="flag" />
        </button>
      </div>
    </Sheet>
  );
}

export function NavModal({ toiletId }: { toiletId: string }) {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const open = useModalStore((state) => state.open);
  const selectToilet = useUIStore((state) => state.selectToilet);
  const toilet = profile?.toilets.find((item) => item.id === toiletId) ?? profile?.closestToilet;
  if (!toilet) return null;

  const minutes = Math.max(1, Math.ceil(toilet.distance / 70));

  const arrive = () => {
    selectToilet(toilet.id);
    close();
    open("checkin", { toiletId: toilet.id });
  };

  return (
    <Sheet
      title="奶蛙导航 · 模拟"
      subtitle={`${toilet.name} · 直线 ${toilet.distance}m · 演示路线，不获取真实定位`}
      className="modal-sheet--nav"
    >
      <div className="nav-simulation">
        <span className="nav-simulation__text">已避开：饭点人流 / 拖地水渍 / 正在维修的隔间</span>
        <span className="nav-simulation__route" />
        <span className="nav-simulation__pin">
          <span>🚽</span>
        </span>
        <img className="nav-simulation__frog" src={assetUrl("assets/images/mascot-peace.webp")} alt="带路的奶蛙" />
      </div>
      <div className="nav-stats">
        <div className="nav-stat">
          <span>预计用时</span>
          <strong>{minutes} 分钟</strong>
        </div>
        <div className="nav-stat">
          <span>沿途纸量</span>
          <strong>{toilet.hasPaper ? "充足" : "自备"}</strong>
        </div>
        <div className="nav-stat">
          <span>排队预测</span>
          <strong>{toilet.rating >= 4.6 ? "0 人" : "3 人"}</strong>
        </div>
      </div>
      <p className="nav-tip">{toilet.notes}。奶蛙会在你到达时提醒你：别忘了冲水。</p>
      <div className="modal-actions">
        <button className="ghost-button" type="button" onClick={close}>
          取消
        </button>
        <button
          className="primary-button"
          type="button"
          onClick={() => {
            selectToilet(toilet.id);
            arrive();
          }}
        >
          假装到达 · 打卡 <Icon name="flag" />
        </button>
      </div>
    </Sheet>
  );
}
