import { useNavigate } from "react-router-dom";

import { api } from "../../shared/api/client";
import type { AvatarDef } from "../../shared/data/catalog";
import { AVATARS, FRIEND_RANKING, REVIEW_FILTERS } from "../../shared/data/catalog";
import { cn, formatNumber, todayCN } from "../../shared/lib/format";
import { applyAction, useTask } from "../../shared/lib/hooks";
import { useModalStore } from "../../shared/stores/modal";
import { useSessionStore } from "../../shared/stores/session";
import { toast } from "../../shared/stores/toast";
import { useUIStore } from "../../shared/stores/ui";
import { AvatarImage, Icon, SectionHeading } from "../../shared/ui/primitives";
import {
  BadgeWall,
  BondSection,
  PetMiniCard,
  ReviewCard,
  SkinRow,
  ZodiacCard,
  avatarFor,
} from "../shared/cards";

function nextIntimacyHint(level: { remaining: number; next?: { level: number; title: string } | null }): string {
  if (!level.next) return "已经封顶，奶蛙守护者。现在轮到你守护别人的坑位。";
  if (level.remaining <= 30) return `再打卡 1 次（+30），就能升到 Lv.${level.next.level}「${level.next.title}」。`;
  if (level.remaining <= 50) return `再写 1 条高质量评价（+50），就能升到 Lv.${level.next.level}「${level.next.title}」。`;
  if (level.remaining <= 110) return `再做 2 个今日任务，就能升到 Lv.${level.next.level}「${level.next.title}」。`;
  return `还差 ${formatNumber(level.remaining)} 头衔分；打卡、评价和今日任务都能涨。`;
}

export function ProfilePage() {
  const profile = useSessionStore((state) => state.profile);
  const open = useModalStore((state) => state.open);
  const navigate = useNavigate();
  const reviewFilter = useUIStore((state) => state.reviewFilter);
  const setReviewFilter = useUIStore((state) => state.setReviewFilter);
  const { run, pending } = useTask();

  if (!profile) return null;

  const level = profile.level;
  const user = profile.user;
  const nextText = level.next
    ? `距离 Lv.${level.next.level}「${level.next.title}」还差 ${formatNumber(level.remaining)} 头衔分`
    : "已经封顶，奶蛙守护者。";
  const unlockedAvatars = AVATARS.filter((avatar) => avatar.level <= level.level).length;
  const unlockedBadges = profile.badges.filter((badge) => badge.unlocked).length;
  const reviews = reviewFilter === "全部" ? profile.reviews : profile.reviews.filter((review) => review.tags.includes(reviewFilter));
  const latest = profile.reviews[0];
  const favoriteToilets = profile.toilets.filter((toilet) => user.favorites.includes(toilet.id));
  const rank =
    [...FRIEND_RANKING.map((row) => ({ points: row.points, me: false })), { points: user.intimacy, me: true }]
      .sort((a, b) => b.points - a.points)
      .findIndex((row) => row.me) + 1;

  const likeReview = (id: string) =>
    run(`review-${id}`, async () => {
      const response = await api.likeReview(id);
      applyAction(response, { toast: false });
      toast("点赞已更新", "❤️", 1500);
    });

  const chooseAvatar = (avatar: AvatarDef) => {
    if (level.level < avatar.level) {
      toast(`需要 Lv.${avatar.level} 才能驾驭这个形象。`, "🔒");
      open("avatarDetail", { avatarId: avatar.id });
      return;
    }
    void run("avatar", async () => {
      const response = await api.setAvatar(avatar.id);
      applyAction(response);
    });
  };

  return (
    <div className="tab-page">
      <div className="profile-cover">
        <img src="/assets/images/hero-paint.webp" alt="古典油画奶蛙" />
        <span className="cover-grain" />
        <div className="cover-top">
          <span className="cover-chip">NCU · QIANHU / PROFILE 002</span>
          <span className="cover-date">
            {todayCN().monthDay} {todayCN().weekday}
          </span>
        </div>
        <div className="cover-quote">
          “我在前湖，
          <br />
          思考下一个坑位。”
        </div>
        <span className="cover-stamp">
          奶蛙
          <br />
          认证
        </span>
      </div>

      <div className="profile-body">
        <article className="identity-card">
          <div className="avatar-wrap">
            <span className="avatar-halo" />
            <button
              className="avatar-frame"
              type="button"
              title="打开个人信息"
              onClick={() => open("personalInfo")}
            >
              <AvatarImage avatar={avatarFor(user.avatarId)} />
            </button>
            <span className="level-chip">Lv.{level.level}</span>
            <span className="online-dot" title="在线，且正在憋着" />
          </div>
          <div className="identity-main">
            <div className="identity-name-row">
              <h1>{user.name}</h1>
              <span className="verified-dot">
                <Icon name="check" />
              </span>
            </div>
            <div className="identity-handle">
              @{user.handle} <span /> {profile.campus.short} · 在线憋着
            </div>
            <button className="title-pill" type="button" onClick={() => open("levels")}>
              Lv.{level.level} {level.title} <Icon name="chevron-right" />
            </button>
            <p className="identity-signature">{user.signature}</p>
          </div>
          <button className="profile-edit" type="button" aria-label="个人信息" onClick={() => open("personalInfo")}>
            <Icon name="edit" />
          </button>
        </article>

        <div className="personal-grid">
          <button className="personal-cell" type="button" onClick={() => open("history")}>
            <span className="personal-cell__icon">
              <Icon name="clock" />
            </span>
            <span>
              <strong>历史记录</strong>
              <small>{profile.reviews.length} 条寻厕足迹</small>
            </span>
            <Icon name="chevron-right" />
          </button>
          <button className="personal-cell" type="button" onClick={() => open("favorites")}>
            <span className="personal-cell__icon">
              <Icon name="heart" />
            </span>
            <span>
              <strong>我的收藏</strong>
              <small>{favoriteToilets.length} 个坑位</small>
            </span>
            <Icon name="chevron-right" />
          </button>
          <button className="personal-cell" type="button" onClick={() => open("following")}>
            <span className="personal-cell__icon">
              <Icon name="trophy" />
            </span>
            <span>
              <strong>关注排行</strong>
              <small>本周第 {rank} 名</small>
            </span>
            <Icon name="chevron-right" />
          </button>
          <button className="personal-cell" type="button" onClick={() => open("myFrogs")}>
            <span className="personal-cell__icon">
              <Icon name="star" />
            </span>
            <span>
              <strong>我的奶蛙</strong>
              <small>{unlockedAvatars} 个形象</small>
            </span>
            <Icon name="chevron-right" />
          </button>
        </div>

        <section className="profile-intimacy">
          <article className="intimacy-card">
            <div className="intimacy-top">
              <div>
                <span className="intimacy-label">TITLE XP · 头衔积分</span>
                <div className="intimacy-value">
                  <strong>{formatNumber(user.intimacy)}</strong>
                  <span>/ {level.next ? formatNumber(level.next.threshold) : "MAX"}</span>
                </div>
              </div>
              <div className="intimacy-next">
                <span>下一站</span>
                <strong>{level.next ? `Lv.${level.next.level} ${level.next.title}` : "封顶"}</strong>
              </div>
            </div>
            <div className="intimacy-bar" style={{ ["--progress" as string]: `${Math.min(100, level.progress).toFixed(1)}%` }}>
              <span className="intimacy-bar__fill" />
              <span className="intimacy-bar__marker">💩</span>
            </div>
            <div className="intimacy-scale">
              <span>Lv.{level.level}</span>
              <strong>{nextText}</strong>
              <span>{level.next ? `Lv.${level.next.level}` : "MAX"}</span>
            </div>
            <div className="intimacy-foot">
              <p>{nextIntimacyHint(level)}</p>
              <button className="mini-ghost-button" type="button" onClick={() => open("levels")}>
                头衔路线 <Icon name="chevron-right" />
              </button>
            </div>
          </article>
        </section>

        <ZodiacCard />
        <BondSection />

        <div className="stat-grid">
          <button className="stat-card" type="button" onClick={() => open("statDetail", { stat: "checkins" })}>
            <span className="stat-card__icon">🚽</span>
            <span className="stat-card__trend">{user.stats.checkins ? "+3 本周" : "新手上路"}</span>
            <strong>
              {formatNumber(user.stats.checkins)}
              <i>次</i>
            </strong>
            <span>打卡厕所数</span>
          </button>
          <button className="stat-card" type="button" onClick={() => open("statDetail", { stat: "likes" })}>
            <span className="stat-card__icon">❤️</span>
            <span className="stat-card__trend">{user.stats.likes ? "TOP 8%" : "等待点赞"}</span>
            <strong>
              {formatNumber(user.stats.likes)}
              <i>赞</i>
            </strong>
            <span>累计获赞数</span>
          </button>
          <button className="stat-card" type="button" onClick={() => open("statDetail", { stat: "reviews" })}>
            <span className="stat-card__icon">✍️</span>
            <span className="stat-card__trend">{user.stats.reviews >= 5 ? "有用 5" : "刚起步"}</span>
            <strong>
              {formatNumber(user.stats.reviews)}
              <i>条</i>
            </strong>
            <span>贡献评价</span>
          </button>
        </div>

        <div className="quick-grid">
          <button className="quick-action" type="button" onClick={() => open("checkin")}>
            <span className="quick-action__icon">🚽</span>
            <span>立即打卡</span>
          </button>
          <button className="quick-action" type="button" onClick={() => open("paperSos")}>
            <span className="quick-action__icon">🧻</span>
            <span>紧急求纸</span>
          </button>
          <button className="quick-action" type="button" onClick={() => navigate("/map")}>
            <span className="quick-action__icon">🧭</span>
            <span>开厕导航</span>
          </button>
          <button className="quick-action" type="button" onClick={() => open("invite")}>
            <span className="quick-action__icon">📣</span>
            <span>邀请厕友</span>
          </button>
        </div>

        <section className="profile-pet">
          <SectionHeading
            title="我的屎壳郎"
            subtitle="去坑位打卡攒便便币，再回来喂它"
            action={
              <button className="section-link" type="button" onClick={() => navigate("/life")}>
                去照顾 <Icon name="chevron-right" />
              </button>
            }
          />
          <PetMiniCard />
        </section>

        <section className="section">
          <SectionHeading
            title={
              <>
                我的形象 <span className="count-stamp">{unlockedAvatars}/{AVATARS.length}</span>
              </>
            }
            subtitle="头衔积分越高，皮囊越离谱。"
            action={
              <button className="section-link" type="button" onClick={() => navigate("/life")}>
                图鉴 <Icon name="chevron-right" />
              </button>
            }
          />
          <div className="skin-row">
            <SkinRow onSelect={chooseAvatar} />
          </div>
        </section>

        <section className="section">
          <SectionHeading
            title={
              <>
                抽象勋章墙 <span className="count-stamp">{unlockedBadges}/{profile.badges.length}</span>
              </>
            }
            subtitle="每一枚都是一段有味道的历史。"
            action={
              <button className="section-link" type="button" onClick={() => navigate("/life")}>
                查看图鉴 <Icon name="chevron-right" />
              </button>
            }
          />
          <div className="badge-wall">
            <BadgeWall onOpen={(badgeId) => open("badgeDetail", { badgeId })} />
          </div>
        </section>

        <section className="section">
          <SectionHeading
            title="我的寻厕足迹"
            subtitle={`最近 ${profile.reviews.length} 条 · 共 ${user.stats.reviews} 条`}
            action={
              <button className="section-link" type="button" onClick={() => open("checkin")}>
                写评价 <Icon name="edit" />
              </button>
            }
          />
          <div className="review-filter">
            {REVIEW_FILTERS.map((filter) => (
              <button
                className={cn("filter-chip", reviewFilter === filter && "is-active")}
                type="button"
                key={filter}
                onClick={() => setReviewFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
          <div className="review-list">
            {reviews.length ? (
              reviews.map((review) => (
                <ReviewCard
                  review={review}
                  key={review.id}
                  onLike={(id) => {
                    if (pending === `review-${id}`) return;
                    likeReview(id);
                  }}
                  onDetail={(id) => open("reviewDetail", { reviewId: id })}
                />
              ))
            ) : (
              <div className="review-empty">
                这里还空空如也。
                <br />
                去完成一次打卡，让奶蛙记住第一个坑位。
              </div>
            )}
          </div>
        </section>

        <section className="footprint-card">
          <div className="footprint-copy">
            <span className="page-kicker">FOOTPRINT / 前湖足迹</span>
            <h3>
              {latest ? (
                <>
                  你曾在『{latest.toilet}』<br />
                  留下过寻厕足迹。
                </>
              ) : (
                "你还没有在前湖留下足迹。"
              )}
            </h3>
            <p>{latest ? `${latest.date} · ${latest.area}` : "下一个坑位，等你打卡。"}</p>
            <button className="footprint-link" type="button" onClick={() => navigate("/map")}>
              查看足迹地图 <Icon name="arrow-up-right" />
            </button>
          </div>
          <div className="mini-map">
            <span className="mini-map__route" />
            <span className="mini-map__pin">
              <span>💩</span>
            </span>
          </div>
        </section>

        <footer className="profile-endnote">
          <strong>奶蛙寻厕 {profile.meta.version}</strong> · 南昌大学前湖校区
          <br />
          数据由 Gin 服务保存于 data/naiwa.json
          <br />
          “本产品不含真实厕所，但包含真实便意。”
        </footer>
      </div>
    </div>
  );
}
