import { useNavigate } from "react-router-dom";

import { api } from "../../shared/api/client";
import { AVATARS, FRIEND_RANKING, LEVELS, ZODIACS } from "../../shared/data/catalog";
import { assetUrl, cn, formatNumber } from "../../shared/lib/format";
import { applyAction, useTask } from "../../shared/lib/hooks";
import { useModalStore } from "../../shared/stores/modal";
import { useSessionStore } from "../../shared/stores/session";
import { toast } from "../../shared/stores/toast";
import { useUIStore } from "../../shared/stores/ui";
import { Icon, PoopRating, Sheet } from "../../shared/ui/primitives";
import { EmptyState } from "../shared/feedback";
import { avatarFor, currentZodiac } from "../shared/cards";

export function PersonalInfoModal() {
  const profile = useSessionStore((state) => state.profile);
  const open = useModalStore((state) => state.open);
  const close = useModalStore((state) => state.close);
  if (!profile) return null;
  const avatar = avatarFor(profile.user.avatarId);

  return (
    <Sheet title="个人信息" subtitle="点任意一行修改。信息先用演示数据也可以。">
      <div className="info-list">
        <button className="info-row" type="button" onClick={() => open("avatarGallery")}>
          <span>头像</span>
          <span className="info-row__value">
            <img src={assetUrl(avatar.img)} alt="" />
            <b>{avatar.name}</b>
            <Icon name="chevron-right" />
          </span>
        </button>
        <button className="info-row" type="button" onClick={() => open("editProfile")}>
          <span>昵称</span>
          <span className="info-row__value">
            <b>{profile.user.name}</b>
            <Icon name="chevron-right" />
          </span>
        </button>
        <button className="info-row" type="button" onClick={() => open("levels")}>
          <span>头衔</span>
          <span className="info-row__value">
            <b>
              Lv.{profile.level.level} {profile.level.title}
            </b>
            <Icon name="chevron-right" />
          </span>
        </button>
        <button className="info-row" type="button" onClick={() => open("editProfile")}>
          <span>个人简介</span>
          <span className="info-row__value info-row__value--bio">
            <b>{profile.user.signature}</b>
            <Icon name="chevron-right" />
          </span>
        </button>
      </div>
      <p className="badge-tip">生日、学院和登录 ID 在「编辑资料」里；头像点击后会打开形象图鉴。</p>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          返回个人中心
        </button>
      </div>
    </Sheet>
  );
}

export function AvatarGalleryModal() {
  const profile = useSessionStore((state) => state.profile);
  const open = useModalStore((state) => state.open);
  const close = useModalStore((state) => state.close);
  if (!profile) return null;
  const unlocked = AVATARS.filter((avatar) => avatar.level <= profile.level.level).length;

  return (
    <Sheet
      title="我的奶蛙形象"
      subtitle={`已解锁 ${unlocked} / ${AVATARS.length} 个；点击查看详情。`}
      className="modal-sheet--gallery"
    >
      <div className="avatar-gallery">
        {AVATARS.map((avatar) => {
          const available = profile.level.level >= avatar.level;
          const current = profile.user.avatarId === avatar.id;
          return (
            <button
              className={cn("avatar-gallery__item", !available && "is-locked", current && "is-current")}
              type="button"
              key={avatar.id}
              onClick={() => open("avatarDetail", { avatarId: avatar.id })}
            >
              <span>
                <img src={assetUrl(avatar.img)} alt="" loading="lazy" />
                {!available ? (
                  <i>
                    <Icon name="lock" />
                  </i>
                ) : null}
              </span>
              <strong>{avatar.name}</strong>
              <small>
                Lv.{avatar.level}
                {current ? " · 使用中" : ""}
              </small>
            </button>
          );
        })}
      </div>
      <p className="badge-tip">形象解锁跟头衔积分相关；这里的「我的奶蛙」和生肖、壳壳分开收藏。</p>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          关闭图鉴
        </button>
      </div>
    </Sheet>
  );
}

export function HistoryModal() {
  const profile = useSessionStore((state) => state.profile);
  const open = useModalStore((state) => state.open);
  const close = useModalStore((state) => state.close);
  if (!profile) return null;

  return (
    <Sheet
      title="历史记录"
      subtitle={`共 ${profile.reviews.length} 条寻厕足迹，按时间倒序。`}
      className="modal-sheet--history"
    >
      {profile.reviews.length ? (
        <div className="history-list">
          {profile.reviews.map((review) => (
            <button
              className="history-row"
              type="button"
              key={review.id}
              onClick={() => open("reviewDetail", { reviewId: review.id })}
            >
              <span className="history-row__date">{review.date}</span>
              <span className="history-row__main">
                <strong>{review.toilet}</strong>
                <small>
                  <PoopRating rating={review.rating} /> · {review.area}
                </small>
              </span>
              <Icon name="chevron-right" />
            </button>
          ))}
        </div>
      ) : (
        <EmptyState emoji="🗒️" title="还没有历史记录" text="完成一次打卡后，这里会出现你的第一条足迹。" />
      )}
      <div className="modal-actions">
        <button className="ghost-button" type="button" onClick={close}>
          关闭
        </button>
        <button className="primary-button" type="button" onClick={() => open("checkin")}>
          去打卡 <Icon name="arrow-right" />
        </button>
      </div>
    </Sheet>
  );
}

export function FavoritesModal() {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const selectToilet = useUIStore((state) => state.selectToilet);
  const navigate = useNavigate();
  if (!profile) return null;
  const favorites = profile.toilets.filter((toilet) => profile.user.favorites.includes(toilet.id));

  return (
    <Sheet
      title="我的收藏"
      subtitle={`${favorites.length} 个坑位 · 收藏会跟着账号保存。`}
      className="modal-sheet--favorites"
    >
      {favorites.length ? (
        <div className="favorite-list">
          {favorites.map((toilet) => (
            <button
              className="favorite-row"
              type="button"
              key={toilet.id}
              onClick={() => {
                selectToilet(toilet.id);
                close();
                navigate("/map");
              }}
            >
              <span className="favorite-row__icon">🚽</span>
              <span className="favorite-row__main">
                <strong>{toilet.name}</strong>
                <small>
                  {toilet.landmark} · {toilet.distance}m · {toilet.hasPaper ? "有纸" : "无纸"}
                </small>
              </span>
              <span className="favorite-row__score">{toilet.rating.toFixed(1)}</span>
              <Icon name="chevron-right" />
            </button>
          ))}
        </div>
      ) : (
        <EmptyState emoji="💛" title="还没有收藏坑位" text="在地图详情点一下爱心，把救命坑位存起来。" />
      )}
      <div className="modal-actions">
        <button
          className="ghost-button"
          type="button"
          onClick={() => {
            close();
            navigate("/map");
          }}
        >
          去地图
        </button>
        <button className="primary-button" type="button" onClick={close}>
          返回个人中心
        </button>
      </div>
    </Sheet>
  );
}

export function FollowingModal() {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  if (!profile) return null;
  const rows = [
    ...FRIEND_RANKING.map((row) => ({ ...row, me: false })),
    {
      name: profile.user.name,
      emoji: "🐸",
      points: profile.user.intimacy,
      badge: `Lv.${profile.level.level} ${profile.level.title}`,
      trend: "我",
      me: true,
    },
  ].sort((a, b) => b.points - a.points);

  return (
    <Sheet title="关注排行" subtitle="本周坑友积分榜 · 演示数据。" className="modal-sheet--following">
      <div className="follow-list">
        {rows.map((row, index) => (
          <div className={cn("follow-row", row.me && "is-me")} key={`${row.name}-${index}`}>
            <span className="follow-rank">{String(index + 1).padStart(2, "0")}</span>
            <span className="follow-avatar">{row.emoji}</span>
            <span className="follow-copy">
              <strong>
                {row.name}
                {row.me ? "（我）" : ""}
              </strong>
              <small>{row.badge}</small>
            </span>
            <span className="follow-score">{formatNumber(row.points)}</span>
            {row.me ? (
              <span className="follow-me">我</span>
            ) : (
              <button
                className="follow-button"
                type="button"
                onClick={(event) => {
                  const button = event.currentTarget;
                  button.classList.toggle("is-on");
                  button.textContent = button.classList.contains("is-on") ? "已关注" : "关注";
                  toast(button.classList.contains("is-on") ? "已关注（演示互动）" : "已取消关注", "👀", 1500);
                }}
              >
                关注
              </button>
            )}
          </div>
        ))}
      </div>
      <p className="badge-tip">榜单和关注按钮目前都是演示交互，不写真实社交关系。</p>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          返回个人中心
        </button>
      </div>
    </Sheet>
  );
}

export function MyFrogsModal() {
  const profile = useSessionStore((state) => state.profile);
  const open = useModalStore((state) => state.open);
  const close = useModalStore((state) => state.close);
  const navigate = useNavigate();
  if (!profile) return null;
  const zodiac = currentZodiac(profile);
  const unlocked = AVATARS.filter((avatar) => avatar.level <= profile.level.level).length;

  return (
    <Sheet
      title="我的奶蛙"
      subtitle={`形象 ${unlocked}/${AVATARS.length} · 本命 ${zodiac ? zodiac.chen : "待填写"} · 壳壳 ${profile.pet.stage.name}`}
      className="modal-sheet--myfrogs"
    >
      <div className="myfrog-section">
        <div className="meta-line">
          <span>我的形象</span>
          <b>{unlocked} 个已解锁</b>
        </div>
        <div className="avatar-gallery">
          {AVATARS.map((avatar) => {
            const available = profile.level.level >= avatar.level;
            const current = profile.user.avatarId === avatar.id;
            return (
              <button
                className={cn("avatar-gallery__item", !available && "is-locked", current && "is-current")}
                type="button"
                key={avatar.id}
                onClick={() => open("avatarDetail", { avatarId: avatar.id })}
              >
                <span>
                  <img src={assetUrl(avatar.img)} alt="" loading="lazy" />
                  {!available ? (
                    <i>
                      <Icon name="lock" />
                    </i>
                  ) : null}
                </span>
                <strong>{avatar.name}</strong>
                <small>
                  Lv.{avatar.level}
                  {current ? " · 使用中" : ""}
                </small>
              </button>
            );
          })}
        </div>
      </div>

      <div className="myfrog-section">
        <div className="meta-line">
          <span>我的本命</span>
          <button type="button" onClick={() => zodiac && open("zodiacDetail", { zodiacId: zodiac.id })}>
            查看生肖图鉴 <Icon name="chevron-right" />
          </button>
        </div>
        {zodiac ? (
          <div className="myfrog-zodiac">
            <img src={assetUrl(zodiac.image)} alt={zodiac.chen} />
            <div>
              <strong>
                {zodiac.name} · {zodiac.chen}
              </strong>
              <p>{zodiac.trait}</p>
            </div>
          </div>
        ) : (
          <EmptyState emoji="🎂" title="还没有本命生肖" text="在编辑资料中填写生日即可唤醒。" small />
        )}
      </div>

      <div className="myfrog-section">
        <div className="meta-line">
          <span>我的壳壳</span>
          <button
            type="button"
            onClick={() => {
              close();
              navigate("/life");
            }}
          >
            去生活页 <Icon name="chevron-right" />
          </button>
        </div>
        <div className="myfrog-pet">
          <img src={assetUrl(profile.pet.stage.image)} alt={profile.pet.name} />
          <div>
            <strong>
              {profile.pet.name} · {profile.pet.stage.name}
            </strong>
            <p>
              成长值 {profile.pet.exp} · 便便币 {profile.pet.points} · 库存{" "}
              {profile.pet.inventory.snack + profile.pet.inventory.toy + profile.pet.inventory.bubble}
            </p>
          </div>
        </div>
      </div>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          收好我的奶蛙
        </button>
      </div>
    </Sheet>
  );
}

export function LevelsModal() {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  if (!profile) return null;
  const current = profile.level.level;

  return (
    <Sheet
      title="头衔路线"
      subtitle={`当前头衔积分 ${formatNumber(profile.user.intimacy)} · 已解锁 ${AVATARS.filter((avatar) => avatar.level <= current).length} 个形象`}
    >
      <div className="level-list">
        {LEVELS.map((item) => {
          const passed = item.level < current;
          const active = item.level === current;
          const delta = Math.max(0, item.threshold - profile.user.intimacy);
          return (
            <div className={cn("level-row", active && "is-current", passed && "is-passed")} key={item.level}>
              <span className="level-num">{passed ? <Icon name="check" /> : `Lv.${item.level}`}</span>
              <div className="level-copy">
                <strong>
                  {item.icon} {item.title}
                </strong>
                <p>{item.desc}</p>
                <span>{item.perk}</span>
              </div>
              <span className="level-state">{active ? "当前" : passed ? "已解锁" : `差 ${formatNumber(delta)}`}</span>
            </div>
          );
        })}
      </div>
      <p className="badge-tip">
        头衔积分来源：打卡 +30、评价 +20、导航 +10、任务 +10–30。
        <br />
        坑位亲密度单独计算：同一个厕位每天首次打卡才结算，并产出便便币。
      </p>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          继续冲 <Icon name="arrow-right" />
        </button>
      </div>
    </Sheet>
  );
}

export function BadgeDetailModal({ badgeId }: { badgeId: string }) {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const badge = profile?.badges.find((item) => item.id === badgeId);
  if (!badge) return null;
  const percent = Math.min(100, (badge.progress / badge.target) * 100);

  return (
    <Sheet title={badge.unlocked ? "勋章已收下" : "这枚勋章还在路上"} subtitle="抽象成就 · 奶蛙认证">
      <div className="badge-showcase">
        <span className={cn("badge-showcase__medal", !badge.unlocked && "is-locked")}>{badge.icon}</span>
        <h3>{badge.name}</h3>
        <p>{badge.desc}</p>
        <div className="badge-progress">
          <div className="badge-progress__head">
            <span>成就进度</span>
            <b>
              {formatNumber(badge.progress)} / {formatNumber(badge.target)}
            </b>
          </div>
          <div className="badge-progress__bar">
            <i style={{ ["--badge-progress" as string]: `${percent}%` }} />
          </div>
        </div>
        <p className="badge-tip">{badge.unlocked ? badge.hint : `解锁提示：${badge.hint}`}</p>
      </div>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          {badge.unlocked ? "收下这枚勋章" : "知道了，去努力"}
        </button>
      </div>
    </Sheet>
  );
}

export function StatDetailModal({ stat }: { stat: "checkins" | "likes" | "reviews" }) {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  if (!profile) return null;
  const stats = profile.user.stats;
  const info = {
    checkins: {
      title: "打卡厕所数",
      value: stats.checkins,
      unit: "次",
      emoji: "🚽",
      line: `你已经为 ${stats.checkins} 个坑位留下足迹，超过 87% 的校园厕友。`,
      detail: "其中 3 个是“没有纸但风景好”的隐藏地点，2 个是“排队 10 分钟但值得”的顶流坑位。",
    },
    likes: {
      title: "累计获赞数",
      value: stats.likes,
      unit: "赞",
      emoji: "❤️",
      line: `累计收到 ${formatNumber(stats.likes)} 个赞，平均每条评价 ${Math.round(stats.likes / Math.max(1, stats.reviews))} 个赞。`,
      detail: "获赞最多的评价经常提到「干净」「有纸」和“香得像酒店大堂”。看来大家真的很在意地面。",
    },
    reviews: {
      title: "贡献评价",
      value: stats.reviews,
      unit: "条",
      emoji: "✍️",
      line: `你贡献了 ${stats.reviews} 条评价，其中 ${Math.min(5, stats.reviews)} 条被厕友标记为“有用”。`,
      detail: "高频词：干净、纸、坑位多、风水宝地、适合摸鱼。奶蛙建议下次少写一点“香得像酒店”。",
    },
  }[stat];

  return (
    <Sheet title={info.title} subtitle="数据来自 Gin API · 仅统计本校园">
      <div className="stat-showcase">
        <span className="stat-showcase__emoji">{info.emoji}</span>
        <strong>
          {formatNumber(info.value)}
          <small>{info.unit}</small>
        </strong>
        <p>{info.line}</p>
      </div>
      <div className="stat-note">{info.detail}</div>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          继续抽象
        </button>
      </div>
    </Sheet>
  );
}

export function AvatarDetailModal({ avatarId }: { avatarId: string }) {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const open = useModalStore((state) => state.open);
  const { run } = useTask();
  const avatar = AVATARS.find((item) => item.id === avatarId);
  if (!profile || !avatar) return null;
  const unlocked = profile.level.level >= avatar.level;
  const current = profile.user.avatarId === avatar.id;

  const choose = () =>
    run("avatar", async () => {
      const response = await api.setAvatar(avatar.id);
      applyAction(response, { close: true });
    });

  return (
    <Sheet title={avatar.name} subtitle={`${avatar.rarity} · 图鉴第 ${AVATARS.indexOf(avatar) + 1} 号`}>
      <div className="avatar-detail">
        <span className={cn("avatar-detail__art", !unlocked && "is-locked")} style={{ ["--avatar-bg" as string]: avatar.bg }}>
          <img src={assetUrl(avatar.img)} alt={avatar.name} className={avatar.cutout ? "" : "is-photo"} />
          {!unlocked ? (
            <span>
              <Icon name="lock" /> 需要 Lv.{avatar.level}
            </span>
          ) : null}
        </span>
        <p className="avatar-detail__quote">“{avatar.quote}”</p>
        <div className="avatar-detail__meta">
          <span>
            解锁条件{" "}
            <b>
              Lv.{avatar.level} {LEVELS[avatar.level - 1].title}
            </b>
          </span>
          <span>
            稀有度 <b>{avatar.rarity}</b>
          </span>
        </div>
      </div>
      {unlocked ? (
        <div className="modal-actions">
          <button
            className="primary-button"
            type="button"
            onClick={current ? close : choose}
          >
            {current ? "当前正在使用" : "设为我的头像"} {current ? null : <Icon name="check" />}
          </button>
        </div>
      ) : (
        <>
          <div className="unlock-hint">
            <strong>当前头衔积分 {formatNumber(profile.user.intimacy)}</strong>
            <span>还差 {formatNumber(Math.max(0, LEVELS[avatar.level - 1].threshold - profile.user.intimacy))} 头衔分。</span>
          </div>
          <div className="modal-actions">
            <button className="primary-button" type="button" onClick={() => open("levels")}>
              查看升级路线 <Icon name="chevron-right" />
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

export function ZodiacDetailModal({ zodiacId }: { zodiacId: string }) {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const open = useModalStore((state) => state.open);
  const zodiac = ZODIACS.find((item) => item.id === zodiacId);
  if (!profile || !zodiac) return null;
  const active = profile.zodiac?.id === zodiacId;

  return (
    <Sheet title={`${zodiac.name} · ${zodiac.chen}`} subtitle="十二生肖奶蛙图鉴">
      <div className="zodiac-modal">
        <span className="zodiac-modal__art">
          <img src={assetUrl(zodiac.image)} alt={`${zodiac.chen}生肖奶蛙`} />
        </span>
        <p>{zodiac.trait}</p>
        {active ? (
          <div className="unlock-hint">
            <strong>这是你的本命生肖奶蛙</strong>
            <span>出生日期：{profile.user.birthday}</span>
          </div>
        ) : (
          <div className="unlock-hint">
            <strong>还没有被你的生日唤醒</strong>
            <span>修改生日，就能把本命奶蛙换成它。</span>
          </div>
        )}
      </div>
      <div className="modal-actions">
        <button
          className="primary-button"
          type="button"
          onClick={() => (active ? close() : open("editProfile"))}
        >
          {active ? "收下本命" : "修改生日"}
        </button>
      </div>
    </Sheet>
  );
}

export function ReviewDetailModal({ reviewId }: { reviewId: string }) {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const review = profile?.reviews.find((item) => item.id === reviewId);
  if (!review) return null;

  return (
    <Sheet title={review.toilet} subtitle={`${review.area} · ${review.distance} · ${review.date}`}>
      <div className="review-detail">
        <div className="review-detail__rating">
          <PoopRating rating={review.rating} />
          <span>{Number(review.rating).toFixed(1)} / 5.0</span>
        </div>
        <div className="review-tags">
          {review.tags.map((tag) => (
            <span className="review-tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>
        <p>{review.text}</p>
        {review.img ? (
          <img src={assetUrl(review.img)} alt={review.caption} style={{ objectPosition: review.imgPosition }} />
        ) : null}
        <div className="review-detail__foot">
          <span>
            <Icon name="heart" /> {formatNumber(review.likes)} 人觉得这条有用
          </span>
          <span>奶蛙认证 · 真实体验</span>
        </div>
      </div>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          关闭
        </button>
      </div>
    </Sheet>
  );
}
