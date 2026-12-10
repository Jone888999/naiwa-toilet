import { api } from "../../shared/api/client";
import { AVATARS, CARE_ACTIONS, LEVELS, PET_ITEMS, PET_STAGES, ZODIACS } from "../../shared/data/catalog";
import { assetUrl, cn, formatNumber } from "../../shared/lib/format";
import { applyAction, useTask } from "../../shared/lib/hooks";
import { useModalStore } from "../../shared/stores/modal";
import { useSessionStore } from "../../shared/stores/session";
import { toast } from "../../shared/stores/toast";
import { Icon, SectionHeading } from "../../shared/ui/primitives";
import { BondSection } from "../shared/cards";

export function LifePage() {
  const profile = useSessionStore((state) => state.profile);
  const open = useModalStore((state) => state.open);
  const { run, pending } = useTask();

  if (!profile) return null;

  const pet = profile.pet;
  const zodiac = profile.zodiac;
  const unlocked = AVATARS.filter((avatar) => avatar.level <= profile.level.level).length;

  const care = (action: (typeof CARE_ACTIONS)[number]) => {
    const stock = pet.inventory[action.item] ?? 0;
    if (stock <= 0) {
      const item = PET_ITEMS.find((entry) => entry.id === action.item);
      open("petShop");
      toast(`背包里没有${item?.name ?? "这个物品"}，先用便便币兑换一个。`, "🛒", 2600);
      return;
    }
    void run(action.id, async () => {
      const response = await api.petCare(action.id);
      applyAction(response);
    });
  };

  const claimReward = (id: number) =>
    run(`reward-${id}`, async () => {
      const response = await api.claimReward(id);
      applyAction(response);
    });

  return (
    <div className="tab-page">
      <section className="life-head">
        <span className="page-kicker">LIFE · 坑位与壳壳</span>
        <h1>
          把某个坑，
          <br />
          养成一只壳壳。
        </h1>
        <p>
          坚持在同一个厕所打卡，积累坑位亲密度和便便币。用便便币去小卖部兑换奶屎球、逗虫棒、泡泡刷，再回来照顾壳壳。
        </p>
      </section>

      <section className="pet-hero">
        <div className="pet-hero__top">
          <span className="pet-stage-pill">
            {pet.stage.name} · STAGE {pet.stage.stage}
          </span>
          <span className="pet-top-actions">
            <button className="text-link" type="button" onClick={() => open("renamePet")}>
              改名
            </button>
            <button className="text-link" type="button" onClick={() => open("petShop")}>
              小卖部
            </button>
          </span>
        </div>
        <div className="pet-hero__main">
          <span className="pet-hero__art">
            <img src={assetUrl(pet.stage.image)} alt={`${pet.name} ${pet.stage.name}`} loading="lazy" />
          </span>
          <div className="pet-hero__copy">
            <span className="page-kicker">MY BEETLE · 推粪小队长</span>
            <h2>{pet.name}</h2>
            <p>{pet.stage.subtitle}</p>
            <div className="pet-exp">
              <span>
                <i style={{ ["--pet-progress" as string]: `${pet.stageProgress}%` }} />
              </span>
              <b>{pet.stageProgress}%</b>
            </div>
            <small>
              成长值 {pet.exp} {pet.stage.next ? `· 下一阶段 ${pet.stage.next}` : "· 已封顶"}
            </small>
          </div>
        </div>
        <div className="pet-wallet">
          <span>
            💩币 <strong>{pet.points}</strong>
          </span>
          <span>
            今日坑位收获 <b>+{pet.dailyEarned}</b>
          </span>
          <button type="button" onClick={() => open("petShop")}>
            壳壳小卖部 <Icon name="chevron-right" />
          </button>
        </div>
        <div className="pet-bars">
          {([
            ["饥饿", pet.hunger, "hunger"],
            ["心情", pet.mood, "mood"],
            ["清洁", pet.clean, "clean"],
          ] as const).map(([label, value, key]) => (
            <div className="pet-bar" key={key}>
              <span>{label}</span>
              <i className={key}>
                <b style={{ ["--pet-bar" as string]: `${value}%` }} />
              </i>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        <div className="pet-care-row">
          {CARE_ACTIONS.map((action) => {
            const stock = pet.inventory[action.item] ?? 0;
            return (
              <button
                className={cn("pet-care", !stock && "is-out")}
                type="button"
                key={action.id}
                style={{ ["--care-color" as string]: action.color }}
                disabled={pending === action.id}
                onClick={() => care(action)}
              >
                <span>
                  {action.icon}
                  <b className="pet-care__stock">×{stock}</b>
                </span>
                <strong>{action.label}</strong>
                <small>{stock ? action.desc : "缺货 · 去小卖部兑换"}</small>
              </button>
            );
          })}
        </div>
        <p className="pet-care-note">
          照顾会消耗背包里的物品。每个坑位每天只结算一次亲密度和便便币，重复打卡不会重复刷。
          <br />
          坑位亲密度越高、连续天数越长，一次能拿到的便便币越多（1–3 枚）。
        </p>
      </section>

      <BondSection />

      <section className="section">
        <SectionHeading
          title="壳壳成长图鉴"
          subtitle="五个阶段，从蛋到雷霆壳王。"
          action={<span className="count-stamp">{pet.stage.stage}/5</span>}
        />
        <div className="pet-stage-row">
          {PET_STAGES.map((stage) => (
            <button
              className={cn("pet-stage-card", pet.stage.stage === stage.stage && "is-current")}
              type="button"
              key={stage.stage}
              onClick={() => open("petStage", { stage: stage.stage })}
            >
              <span>
                <img src={assetUrl(stage.image)} alt={stage.name} loading="lazy" />
              </span>
              <strong>{stage.name}</strong>
              <small>{stage.threshold}+</small>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeading
          title="十二生肖奶蛙"
          subtitle={zodiac ? `你的本命：${zodiac.chen}` : "填生日唤醒本命"}
          action={<span className="count-stamp">12 只</span>}
        />
        <div className="zodiac-grid">
          {ZODIACS.map((item) => {
            const isCurrent = zodiac?.id === item.id;
            return (
              <button
                className={cn("zodiac-tile", isCurrent && "is-current")}
                type="button"
                key={item.id}
                onClick={() => open("zodiacDetail", { zodiacId: item.id })}
              >
                <span>
                  <img src={assetUrl(item.image)} alt={`${item.chen}生肖奶蛙`} loading="lazy" />
                </span>
                <strong>{item.name}</strong>
                <small>{item.chen}</small>
                {isCurrent ? <b>本命</b> : null}
              </button>
            );
          })}
        </div>
      </section>

      <section className="section">
        <SectionHeading
          title={
            <>
              我的形象 <span className="count-stamp">{unlocked}/{AVATARS.length}</span>
            </>
          }
          subtitle="达到头衔自动解锁，点击可设为头像。"
          action={<span className="section-link">Lv.{profile.level.level}</span>}
        />
        <div className="collection-grid">
          {AVATARS.map((avatar) => {
            const isUnlocked = profile.level.level >= avatar.level;
            const active = profile.user.avatarId === avatar.id;
            return (
              <button
                className={cn("collect-card", !isUnlocked && "is-locked", active && "is-active")}
                type="button"
                key={avatar.id}
                onClick={() => open("avatarDetail", { avatarId: avatar.id })}
              >
                <span className="collect-card__media">
                  <span className="collect-card__rarity">{avatar.rarity}</span>
                  <span className="collect-card__level">Lv.{avatar.level}</span>
                  <img src={assetUrl(avatar.img)} className={avatar.cutout ? "" : "is-photo"} alt="" loading="lazy" />
                  {!isUnlocked ? (
                    <span className="collect-card__lock">
                      <Icon name="lock" />
                      <span>需要 Lv.{avatar.level}</span>
                    </span>
                  ) : null}
                </span>
                <span className="collect-card__body">
                  <h3>{avatar.name}</h3>
                  <p>{avatar.quote}</p>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="section">
        <SectionHeading
          title="头衔补给站"
          subtitle="达到对应头衔即可领取，不扣头衔积分。"
          action={<span className="count-stamp">{profile.rewards.filter((reward) => reward.claimed).length}/3 已领</span>}
        />
        <div className="reward-list">
          {profile.rewards.map((reward) => (
            <div className="reward-row" key={reward.id}>
              <span className="reward-thumb">{reward.icon}</span>
              <span className="reward-copy">
                <strong>{reward.title}</strong>
                <span>{reward.desc}</span>
              </span>
              <button
                className={cn("reward-status", reward.ready && "is-ready")}
                type="button"
                disabled={reward.claimed || !reward.ready}
                onClick={() => claimReward(reward.id)}
              >
                {reward.claimed ? "已领取" : reward.ready ? (pending === `reward-${reward.id}` ? "领取中" : "领取") : `Lv.${reward.requiredLevel}`}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeading
          title="头衔路线"
          subtitle="从初来乍到到奶蛙守护者，一共七站。"
          action={
            <button className="section-link" type="button" onClick={() => open("levels")}>
              全部 <Icon name="chevron-right" />
            </button>
          }
        />
        <div className="reward-list">
          {LEVELS.slice(Math.max(0, profile.level.level - 2), Math.min(LEVELS.length, profile.level.level + 2)).map((item) => (
            <div className="reward-row" key={item.level}>
              <span className="reward-thumb">{item.icon}</span>
              <span className="reward-copy">
                <strong>
                  Lv.{item.level} {item.title}
                </strong>
                <span>{item.perk}</span>
              </span>
              <span className={cn("reward-status", item.level === profile.level.level && "is-ready")}>
                {item.level < profile.level.level
                  ? "已达成"
                  : item.level === profile.level.level
                    ? "当前"
                    : `差 ${formatNumber(item.threshold - profile.user.intimacy)}`}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
