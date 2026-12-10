import { useNavigate } from "react-router-dom";

import {
  AVATARS,
  ZODIACS,
  type AvatarDef,
} from "../../shared/data/catalog";
import type { Profile, ReviewView, TaskProgress, ToiletBondView } from "../../shared/api/types";
import { assetUrl, cn, formatNumber } from "../../shared/lib/format";
import { useModalStore } from "../../shared/stores/modal";
import { useSessionStore } from "../../shared/stores/session";
import { useUIStore } from "../../shared/stores/ui";
import { AvatarImage, Icon, PoopRating, SectionHeading } from "../../shared/ui/primitives";

export function currentZodiac(profile: Profile) {
  if (!profile.zodiac) return null;
  const base = ZODIACS.find((item) => item.id === profile.zodiac?.id);
  return { ...(base ?? {}), ...profile.zodiac };
}

export function ZodiacCard({ compact = false }: { compact?: boolean }) {
  const profile = useSessionStore((state) => state.profile);
  const open = useModalStore((state) => state.open);
  if (!profile) return null;
  const zodiac = currentZodiac(profile);

  if (!zodiac) {
    return (
      <article className="zodiac-card zodiac-card--empty">
        <span className="zodiac-card__art zodiac-card__art--empty">🎂</span>
        <div className="zodiac-card__copy">
          <span className="page-kicker">BIRTH NAIWA</span>
          <h3>还没有本命生肖奶蛙</h3>
          <p>填上生日，奶蛙会换上你的生肖形态。</p>
          <button className="text-link" type="button" onClick={() => open("editProfile")}>
            去填生日
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className={cn("zodiac-card", compact && "zodiac-card--compact")}>
      <span
        className="zodiac-card__art"
        style={{ background: zodiac.id === "rooster" ? "#fff0b8" : "var(--butter)" }}
      >
        <img src={assetUrl(zodiac.image)} alt={`${zodiac.chen}生肖奶蛙`} loading="lazy" />
      </span>
      <div className="zodiac-card__copy">
        <span className="page-kicker">BIRTH NAIWA · 本命生肖</span>
        <h3>
          {zodiac.name} · {zodiac.chen}
        </h3>
        <p>{zodiac.trait}</p>
        <span className="zodiac-card__birth">{profile.user.birthday} · 每次登录都被奶蛙记住</span>
      </div>
      <span className="zodiac-card__stamp">{zodiac.chen.slice(-1)}</span>
    </article>
  );
}

export function PetMiniCard() {
  const profile = useSessionStore((state) => state.profile);
  const navigate = useNavigate();
  if (!profile) return null;
  const pet = profile.pet;
  return (
    <button className="pet-mini-card" type="button" onClick={() => navigate("/life")}>
      <span className="pet-mini-card__art">
        <img src={assetUrl(pet.stage.image)} alt={`${pet.name} ${pet.stage.name}`} loading="lazy" />
      </span>
      <span className="pet-mini-card__copy">
        <span className="page-kicker">MY BEETLE</span>
        <strong>
          {pet.name} · {pet.stage.name}
        </strong>
        <span className="pet-mini-card__bar">
          <i style={{ ["--pet-progress" as string]: `${pet.stageProgress}%` }} />
        </span>
        <small>
          成长值 {pet.exp} · 💩币 {pet.points} · 今日已赚 {pet.dailyEarned}
        </small>
      </span>
      <span className="pet-mini-card__arrow">
        <Icon name="chevron-right" />
      </span>
    </button>
  );
}

export function BondSection() {
  const profile = useSessionStore((state) => state.profile);
  const selectToilet = useUIStore((state) => state.selectToilet);
  const navigate = useNavigate();
  if (!profile) return null;
  const bonds = profile.toiletBonds.slice(0, 3);

  const openToilet = (bond: ToiletBondView) => {
    selectToilet(bond.toiletId);
    navigate("/map");
  };

  if (!bonds.length) {
    return (
      <section className="section bond-section">
        <SectionHeading
          title="坑位亲密度"
          subtitle="亲密度不是对所有人，是对某个具体的坑。"
          action={<span className="count-stamp">0 个</span>}
        />
        <div className="bond-empty">
          <span>🚽</span>
          <div>
            <strong>还没有常去的坑位</strong>
            <p>在同一个厕所坚持打卡，会积累专属亲密度和便便币，用来养壳壳。</p>
          </div>
          <button className="mini-ghost-button" type="button" onClick={() => navigate("/map")}>
            去地图
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="section bond-section">
      <SectionHeading
        title="坑位亲密度"
        subtitle="对同一个厕所的坚持，会变成壳壳的养成物资。"
        action={<span className="count-stamp">{profile.toiletBonds.length} 个</span>}
      />
      <div className="bond-list">
        {bonds.map((bond) => (
          <button className="bond-row" type="button" key={bond.toiletId} onClick={() => openToilet(bond)}>
            <span className="bond-row__icon">🚽</span>
            <span className="bond-row__copy">
              <strong>{bond.name}</strong>
              <span>
                Lv.{bond.level} {bond.title} · {bond.checkins} 次 · 连续 {bond.streak} 天
              </span>
              <i>
                <b style={{ ["--bond-progress" as string]: `${bond.progress}%` }} />
              </i>
            </span>
            <span className="bond-row__value">
              {bond.intimacy}
              <small>/ {bond.nextThreshold || "MAX"}</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function ReviewCard({
  review,
  onLike,
  onDetail,
}: {
  review: ReviewView;
  onLike: (id: string) => void;
  onDetail: (id: string) => void;
}) {
  return (
    <article className="review-card">
      <div className="review-head">
        <div className="review-place">
          <span className="review-place__icon">
            <Icon name="toilet" />
          </span>
          <div>
            <h3>{review.toilet}</h3>
            <p>
              {review.area} <span /> {review.distance}
            </p>
          </div>
        </div>
        <div className="review-rating">
          <PoopRating rating={review.rating} />
          <small>{Number(review.rating).toFixed(1)} / 5.0</small>
        </div>
      </div>
      <div className="review-tags">
        {review.tags.map((tag, index) => (
          <span className={cn("review-tag", index === 0 && "is-hot")} key={tag}>
            {tag}
          </span>
        ))}
      </div>
      <p className="review-text">{review.text}</p>
      {review.img ? (
        <div className="review-photo">
          <img
            src={assetUrl(review.img)}
            alt={review.caption || "评价配图"}
            loading="lazy"
            style={{ objectPosition: review.imgPosition || "center" }}
          />
          <span className="review-photo__caption">{review.caption || "奶蛙实拍"}</span>
        </div>
      ) : null}
      <div className="review-foot">
        <span className="review-date">{review.date} · 来自奶蛙客户端</span>
        <div className="review-actions">
          <button
            className={cn("review-like", review.liked && "is-liked")}
            type="button"
            aria-label={review.liked ? "取消点赞" : "点赞"}
            onClick={() => onLike(review.id)}
          >
            <Icon name="heart" /> <span>{formatNumber(review.likes)}</span>
          </button>
          <button className="review-more" type="button" onClick={() => onDetail(review.id)}>
            详情 <Icon name="chevron-right" />
          </button>
        </div>
      </div>
    </article>
  );
}

export function SkinRow({ onSelect }: { onSelect: (avatar: AvatarDef) => void }) {
  const profile = useSessionStore((state) => state.profile);
  if (!profile) return null;
  return (
    <>
      {AVATARS.map((avatar) => {
        const unlocked = profile.level.level >= avatar.level;
        const selected = avatar.id === profile.user.avatarId;
        return (
          <button
            className={cn("skin-card", selected && "is-selected", !unlocked && "is-locked")}
            type="button"
            key={avatar.id}
            aria-label={`${avatar.name}${unlocked ? "" : `，需要 Lv.${avatar.level}`}`}
            onClick={() => onSelect(avatar)}
          >
            <span className="skin-card__image">
              <AvatarImage avatar={avatar} alt="" />
              {!unlocked ? (
                <span className="skin-card__lock">
                  <Icon name="lock" />
                  <span>Lv.{avatar.level}</span>
                </span>
              ) : null}
            </span>
            <span className="skin-card__name">{avatar.name}</span>
            <span className="skin-card__meta">{avatar.rarity}</span>
          </button>
        );
      })}
    </>
  );
}

export function BadgeWall({ onOpen }: { onOpen: (id: string) => void }) {
  const profile = useSessionStore((state) => state.profile);
  if (!profile) return null;
  return (
    <>
      {profile.badges.map((badge) => (
        <button
          className={cn("badge-card", badge.unlocked ? "is-unlocked" : "is-locked")}
          type="button"
          key={badge.id}
          aria-label={badge.name}
          onClick={() => onOpen(badge.id)}
        >
          <span className="badge-medal" style={{ ["--badge-bg" as string]: badge.bg }} aria-hidden="true">
            {badge.icon}
          </span>
          <span className="badge-card__name">{badge.name}</span>
          <span className="badge-card__state">
            {badge.unlocked ? "已解锁" : `${badge.progress}/${badge.target}`}
          </span>
        </button>
      ))}
    </>
  );
}

export function TaskRows({
  onClaim,
  onAction,
  pending,
}: {
  onClaim: (id: string) => void;
  onAction: (task: TaskProgress) => void;
  pending: string | null;
}) {
  const profile = useSessionStore((state) => state.profile);
  if (!profile) return null;
  return (
    <>
      {profile.tasks.map((task) => {
        const pct = Math.min(100, (task.progress / task.target) * 100);
        return (
          <div className="task-row" key={task.id}>
            <span className="task-icon" aria-hidden="true">
              {task.icon}
            </span>
            <div className="task-copy">
              <strong>{task.title}</strong>
              <span>{task.desc}</span>
              <div className="task-progress">
                <span>
                  <i style={{ ["--task-progress" as string]: `${pct}%` }} />
                </span>
                <b>
                  {task.progress}/{task.target} {task.unit}
                </b>
              </div>
            </div>
            <span className="task-reward">+{task.reward}💩</span>
            {task.claimed ? (
              <button className="task-action is-done" type="button" disabled>
                已领取
              </button>
            ) : task.canClaim ? (
              <button
                className="task-action"
                type="button"
                onClick={() => onClaim(task.id)}
                disabled={pending === task.id}
              >
                {pending === task.id ? "领取中…" : `领 +${task.reward}`}
              </button>
            ) : (
              <button className="task-action" type="button" onClick={() => onAction(task)}>
                去完成
              </button>
            )}
          </div>
        );
      })}
    </>
  );
}

export function avatarFor(id: string): AvatarDef {
  return AVATARS.find((item) => item.id === id) ?? AVATARS[0];
}

export function useOpenToilet() {
  const selectToilet = useUIStore((state) => state.selectToilet);
  const navigate = useNavigate();
  return (toiletId: string) => {
    selectToilet(toiletId);
    navigate("/map");
  };
}
