import { api } from "../../shared/api/client";
import type { PostView } from "../../shared/api/types";
import { assetUrl, copyText, formatNumber } from "../../shared/lib/format";
import { applyAction } from "../../shared/lib/hooks";
import { useModalStore } from "../../shared/stores/modal";
import { useSessionStore } from "../../shared/stores/session";
import { toast } from "../../shared/stores/toast";
import { Icon, SectionHeading } from "../../shared/ui/primitives";
import { avatarFor } from "../shared/cards";

function PostText({ text }: { text: string }) {
  const parts = text.split(/(#[^#\s]+)/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("#") ? (
          <span className="hash" key={index}>
            {part}
          </span>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

function PostCard({ post }: { post: PostView }) {
  const open = useModalStore((state) => state.open);

  const like = async () => {
    try {
      const response = await api.likePost(post.id);
      applyAction(response, { toast: false });
      toast("动态点赞已更新", "❤️", 1400);
    } catch (error) {
      toast(error instanceof Error ? error.message : "点赞失败", "⚠️");
    }
  };

  const share = async () => {
    const ok = await copyText(`${post.user} 在奶蛙寻厕说：${post.text} —— 南昌大学前湖校区`);
    toast(ok ? "动态内容已复制。" : "分享失败，截图发过去也算。", "🔗", 2000);
  };

  return (
    <article className="post-card">
      <div className="post-head">
        <span className="post-avatar" style={{ background: post.avatarBg || "#ffe08c" }} aria-hidden="true">
          {post.avatarEmoji || "🐸"}
        </span>
        <div className="post-user">
          <strong>
            {post.user} <span className="post-badge">· {post.badge}</span>
          </strong>
          <span>{post.time} · 来自奶蛙客户端</span>
        </div>
        <button
          className="post-more"
          type="button"
          aria-label="更多"
          onClick={() => toast("更多功能还在通厕所，先试试点赞。", "🚽")}
        >
          ···
        </button>
      </div>
      <p className="post-text">
        <PostText text={post.text} />
      </p>
      {post.img ? (
        <div className="post-media">
          <img
            src={assetUrl(post.img)}
            alt={post.imgCaption || "动态配图"}
            loading="lazy"
            style={{ objectPosition: post.imgPosition || "center" }}
          />
          <span className="post-media__label">{post.imgCaption || "奶蛙现场"}</span>
        </div>
      ) : null}
      <div className="post-actions">
        <button className={`post-action ${post.liked ? "is-liked" : ""}`} type="button" onClick={like}>
          <Icon name="heart" /> <span>{formatNumber(post.likes)}</span>
        </button>
        <button className="post-action" type="button" onClick={() => open("postComment", { postId: post.id })}>
          <Icon name="comment" /> <span>{formatNumber(post.comments)}</span>
        </button>
        <button className="post-action" type="button" onClick={share}>
          <Icon name="share" /> <span>分享</span>
        </button>
        <span className="post-action post-action--end">#厕所文学</span>
      </div>
    </article>
  );
}

export function CirclePage() {
  const profile = useSessionStore((state) => state.profile);
  const open = useModalStore((state) => state.open);

  if (!profile) return null;

  return (
    <div className="tab-page">
      <section className="circle-hero">
        <div className="circle-hero__content">
          <span className="page-kicker">CIRCLE · 前湖厕友</span>
          <h1>厕所文学圈</h1>
          <p>讨论坑位、纸品、隔音，以及人生里那些“急”。</p>
          <span className="circle-hero__tag">本周话题 #憋不住文学#</span>
        </div>
        <img className="circle-hero__frog" src="/assets/images/mascot-think.webp" alt="" aria-hidden="true" />
      </section>

      <div className="composer">
        <span className="composer__avatar">
          <img
            className={avatarFor(profile.user.avatarId).cutout ? "" : "is-photo"}
            src={assetUrl(avatarFor(profile.user.avatarId).img)}
            alt=""
          />
        </span>
        <button type="button" onClick={() => open("compose")}>
          分享一条有味道的动态…
        </button>
        <button className="composer__send" type="button" aria-label="发动态" onClick={() => open("compose")}>
          <Icon name="plus" />
        </button>
      </div>

      <div className="challenge-banner">
        <strong># 本周抽象命题 #</strong>
        <p>
          “如果坑位有 MBTI，你遇到的是 I 人还是 E 人？”
          <br />
          优质投稿会被奶蛙做成表情包。
        </p>
        <span>?</span>
      </div>

      <div className="post-list">
        {profile.posts.map((post) => (
          <PostCard post={post} key={post.id} />
        ))}
      </div>

      <section className="section sticker-section">
        <SectionHeading
          title="新奶蛙图鉴"
          subtitle="从你提供的奶蛙 AI 原图中新增的编辑素材"
          action={<span className="count-stamp">5 张</span>}
        />
        <div className="sticker-row">
          {[
            { src: "mascot-dress.webp", alt: "穿裙子的奶蛙", caption: "奶蛙礼服限定" },
            { src: "frog-umbrella.webp", alt: "打伞的奶蛙", caption: "前湖雨天" },
            { src: "frog-sit.webp", alt: "窗边奶蛙", caption: "等坑位限定" },
            { src: "frog-car.webp", alt: "车里奶蛙", caption: "赶场限定" },
          ].map((item) => (
            <figure key={item.src}>
              <img src={assetUrl(`assets/images/${item.src}`)} alt={item.alt} loading="lazy" />
              <figcaption>{item.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <div className="challenge-banner challenge-banner--footer">
        <strong>奶蛙礼貌提醒</strong>
        <p>发帖可以抽象，坐标尽量真实。别让来找纸的人跑空。</p>
        <span>🧻</span>
      </div>
    </div>
  );
}
