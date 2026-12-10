import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { api } from "../../shared/api/client";
import { MOOD } from "../../shared/data/catalog";
import { assetUrl, greeting, urgencyLabel, walkingMinutes } from "../../shared/lib/format";
import { applyAction, useTask } from "../../shared/lib/hooks";
import { useModalStore } from "../../shared/stores/modal";
import { useSessionStore } from "../../shared/stores/session";
import { toast } from "../../shared/stores/toast";
import { useCurrentLocation, useUIStore } from "../../shared/stores/ui";
import { AvatarImage, Icon, SectionHeading } from "../../shared/ui/primitives";
import { Button } from "../shared/Button";
import { PetMiniCard, TaskRows, ZodiacCard, avatarFor } from "../shared/cards";
import { useNavigateToilet } from "../map/useNavigateToilet";

export function TodayPage() {
  const profile = useSessionStore((state) => state.profile);
  const navigate = useNavigate();
  const open = useModalStore((state) => state.open);
  const navigateToilet = useNavigateToilet();
  const { pending, run } = useTask();

  const urgency = useUIStore((state) => state.urgency);
  const setUrgency = useUIStore((state) => state.setUrgency);
  const selectToilet = useUIStore((state) => state.selectToilet);
  const location = useCurrentLocation();
  const [tipIndex, setTipIndex] = useState(() => Math.floor(Math.random() * MOOD.homeTips.length));

  if (!profile) return null;

  const toilet = profile.closestToilet;
  const urgencyInfo = urgencyLabel(urgency);
  const bond = profile.toiletBonds.find((item) => item.toiletId === toilet.id);
  const tasksClaimed = profile.tasks.filter((task) => task.claimed).length;
  const ranking = profile.toilets
    .slice()
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 3);

  const claimTask = (id: string) =>
    run(id, async () => {
      const response = await api.claimTask(id);
      applyAction(response);
    });

  const handleTaskAction = (task: { action: string }) => {
    if (task.action === "checkin") open("checkin", {});
    else if (task.action === "go-map") navigate("/map");
    else if (task.action === "invite") open("invite");
  };

  const openToilet = (toiletId: string) => {
    selectToilet(toiletId);
    navigate("/map");
  };

  return (
    <div className="tab-page">
      <header className="home-head">
        <div>
          <button className="campus-chip" type="button" onClick={() => open("locationPicker")}>
            <Icon name="location" /> 当前定位 · {location.short}
          </button>
          <h1>
            {greeting()}，<em>{profile.user.name}</em>
          </h1>
          <p>今天也把生理需求安排得明明白白。</p>
        </div>
        <button className="home-avatar" type="button" aria-label="打开我的主页" onClick={() => navigate("/me")}>
          <AvatarImage avatar={avatarFor(profile.user.avatarId)} />
        </button>
      </header>

      <section className="nearest-card">
        <div className="nearest-card__top">
          <span className="page-kicker">NEAREST SAFE TOILET</span>
          <span className="open-badge">
            {toilet.open24h ? "24H" : "营业中"} · {toilet.openHours}
          </span>
        </div>
        <div className="nearest-card__main">
          <div>
            <h2>{toilet.name}</h2>
            <p>{toilet.area}</p>
            <div className="nearest-card__stats">
              <span>
                <strong>{toilet.distance}</strong>m
              </span>
              <span>步行 {walkingMinutes(toilet.distance)} 分钟</span>
              <span>{toilet.stalls} 个坑位</span>
            </div>
          </div>
          <div className="nearest-card__distance">
            <strong>{toilet.distance}</strong>
            <span>米</span>
          </div>
        </div>
        <div className="nearest-card__tags">
          {toilet.hasPaper ? (
            <span className="fact fact--paper">
              <Icon name="paper" /> 有纸
            </span>
          ) : (
            <span className="fact fact--warn">无纸预警</span>
          )}
          {toilet.accessible ? (
            <span className="fact">
              <Icon name="user" /> 无障碍
            </span>
          ) : null}
          {toilet.open24h ? (
            <span className="fact">
              <Icon name="clock" /> 24h
            </span>
          ) : null}
          {toilet.babyRoom ? <span className="fact">母婴室</span> : null}
        </div>
        {bond ? (
          <div className="nearest-bond">
            <span>
              你与这里 <strong>Lv.{bond.level} {bond.title}</strong>
            </span>
            <span>
              {bond.checkins} 次 · 连续 {bond.streak} 天 · {bond.todayChecked ? "今日已打卡" : "今日待打卡"}
            </span>
          </div>
        ) : (
          <div className="nearest-bond nearest-bond--empty">
            你还没有和这个坑位混熟。打一次卡，开始积累坑位亲密度。
          </div>
        )}
        <div className="nearest-card__report">
          <Icon name="sparkle" /> {toilet.report || "暂无最新情报"}
        </div>
        <div className="nearest-card__actions">
          <Button icon="navigation" onClick={() => void navigateToilet(toilet.id)}>
            带我去
          </Button>
          <Button variant="ghost" onClick={() => navigate("/map")}>
            看全校地图
          </Button>
        </div>
      </section>

      <section className="urgency-card">
        <div className="urgency-card__head">
          <div>
            <span className="page-kicker">BODY SIGNAL</span>
            <h2>现在，有多急？</h2>
          </div>
          <span className="urgency-card__emoji">{urgencyInfo.emoji}</span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          step="5"
          value={urgency}
          aria-label="便意紧急程度"
          onChange={(event) => setUrgency(Number(event.target.value))}
        />
        <div className="urgency-card__labels">
          <span>岁月静好</span>
          <strong>{urgencyInfo.label}</strong>
          <span>十万火急</span>
        </div>
        <p>
          {urgencyInfo.note}。奶蛙会优先推荐 {toilet.landmark} 的 {toilet.name}。
        </p>
      </section>

      <div className="today-duo">
        <ZodiacCard compact />
        <PetMiniCard />
      </div>

      <section className="section">
        <SectionHeading
          title="南大家园 · 校园服务"
          subtitle="与校园生活相关的快捷入口"
          action={<span className="count-stamp">6 项</span>}
        />
        <div className="service-grid">
          {profile.services.map((service, index) => (
            <button
              className="service-card"
              type="button"
              key={service.title}
              data-tone={service.tone || "cream"}
              onClick={() => open("service", { index })}
            >
              <span className="service-card__icon">{service.icon}</span>
              <strong>{service.title}</strong>
              <span>{service.desc}</span>
              {service.badge ? <b>{service.badge}</b> : null}
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeading
          title="今日任务"
          subtitle="做完可以领头衔分，攒便便币喂壳壳。"
          action={<span className="count-stamp">{tasksClaimed}/4 已领</span>}
        />
        <div className="task-card">
          <TaskRows pending={pending} onClaim={claimTask} onAction={handleTaskAction} />
        </div>
      </section>

      <section className="section">
        <SectionHeading
          title="厕友实时情报"
          subtitle="来自前湖校区的匿名上报"
          action={
            <button className="section-link" type="button" onClick={() => open("notifications")}>
              全部 <Icon name="chevron-right" />
            </button>
          }
        />
        <div className="intel-list">
          {profile.notices.map((notice) => (
            <div className="intel-row" key={notice.title}>
              <span className="intel-row__icon">{notice.icon}</span>
              <div>
                <strong>{notice.title}</strong>
                <p>{notice.text}</p>
              </div>
              <span className="intel-row__time">{notice.time}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeading
          title="校园厕所热榜"
          subtitle="由前湖厕友用双脚投票"
          action={
            <button className="section-link" type="button" onClick={() => navigate("/map")}>
              去地图 <Icon name="chevron-right" />
            </button>
          }
        />
        <div className="ranking-card">
          {ranking.map((item, index) => (
            <button className="ranking-row" type="button" key={item.id} onClick={() => openToilet(item.id)}>
              <span className="ranking-num">{String(index + 1).padStart(2, "0")}</span>
              <span className="nearby-icon">🚽</span>
              <span className="ranking-info">
                <strong>{item.name}</strong>
                <span>
                  {item.landmark} · {item.stalls} 个坑位 · {item.openHours}
                </span>
              </span>
              <span className="ranking-score">{item.rating.toFixed(1)} 💩</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section meme-section">
        <SectionHeading
          title="今日奶蛙表情包"
          subtitle="用户提供的 AI 奶蛙原图，已进行透明化与排版适配"
          action={<span className="count-stamp">滑动看看</span>}
        />
        <div className="meme-strip">
          {[
            { src: "frog-umbrella.webp", alt: "打伞的奶蛙", text: "雨天也要体面。" },
            { src: "frog-sit.webp", alt: "坐在窗边的奶蛙", text: "等坑位时的我。" },
            { src: "frog-car.webp", alt: "车里的奶蛙", text: "来不及了，去下一个。" },
            { src: "frog-sideeye.webp", alt: "侧眼的奶蛙", text: "听到隔壁没冲水。" },
            { src: "frog-raft.webp", alt: "木筏上的奶蛙", text: "厕友团建。" },
          ].map((meme) => (
            <article className="meme-tile" key={meme.src}>
              <img src={assetUrl(`assets/images/${meme.src}`)} alt={meme.alt} loading="lazy" />
              <p>{meme.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-tip-card">
        <span className="home-tip-card__icon">💡</span>
        <div>
          <strong>前湖生存提示</strong>
          <p>{MOOD.homeTips[tipIndex % MOOD.homeTips.length]}</p>
        </div>
        <button
          type="button"
          aria-label="换一条"
          onClick={() => {
            const next = Math.floor(Math.random() * MOOD.homeTips.length);
            setTipIndex(next);
            toast(MOOD.homeTips[next], "💡", 3200);
          }}
        >
          <Icon name="refresh" />
        </button>
      </section>

      <section className="home-quote">
        “{MOOD.litter[urgency % MOOD.litter.length]}”<span>—— NAIWA LAB</span>
      </section>
    </div>
  );
}
