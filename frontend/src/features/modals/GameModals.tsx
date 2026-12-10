import { useEffect, useMemo, useState } from "react";

import { api } from "../../shared/api/client";
import {
  AVATARS,
  CHECKIN_TAGS,
  PET_ITEMS,
  PET_STAGES,
  POOP_LABELS,
} from "../../shared/data/catalog";
import { assetUrl, cn } from "../../shared/lib/format";
import { applyAction, useTask } from "../../shared/lib/hooks";
import { useModalStore, type LevelUpData } from "../../shared/stores/modal";
import { useSessionStore } from "../../shared/stores/session";
import { toast } from "../../shared/stores/toast";
import { useUIStore } from "../../shared/stores/ui";
import { Icon, Sheet } from "../../shared/ui/primitives";

function burstConfetti() {
  const screen = document.getElementById("screen");
  if (!screen) return;
  const emojis = ["💩", "✨", "🧻", "⚡", "🚽", "🌟", "🐞"];
  for (let i = 0; i < 28; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    piece.style.left = `${6 + Math.random() * 88}%`;
    piece.style.setProperty("--size", `${12 + Math.random() * 18}px`);
    piece.style.setProperty("--duration", `${2 + Math.random() * 1.6}s`);
    piece.style.setProperty("--delay", `${Math.random() * 0.35}s`);
    piece.style.setProperty("--drift", `${-70 + Math.random() * 140}px`);
    screen.appendChild(piece);
    window.setTimeout(() => piece.remove(), 4000);
  }
}

export function CheckinModal({ toiletId }: { toiletId?: string }) {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const selectedToiletId = useUIStore((state) => state.selectedToiletId);

  const initialToilet =
    profile?.toilets.find((item) => item.id === (toiletId || selectedToiletId))?.id ??
    profile?.closestToilet.id ??
    "";

  const [picked, setPicked] = useState(initialToilet);
  const [rating, setRating] = useState(5);
  const [tags, setTags] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!profile) return null;

  const toggleTag = (tag: string) => {
    setTags((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : current.length >= 4 ? current : [...current, tag],
    );
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await api.checkin({ toiletId: picked, rating, tags, text: text.trim() });
      applyAction(response, { close: true, toast: false });
      toast(response.message ?? "打卡成功", "🚽", 2400);
    } catch (err) {
      setError(err instanceof Error ? err.message : "打卡失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      title="今天，在哪里解放？"
      subtitle="打卡 +30 头衔分；写 10 字以上评价再 +20。每个坑位每天只结算一次坑位亲密度和便便币。"
      className="modal-sheet--checkin"
    >
      <form onSubmit={submit} noValidate>
        <div className="modal-section">
          <h3>选择坑位</h3>
          <div className="toilet-picker">
            {profile.toilets.map((toilet) => {
              const bond = profile.toiletBonds.find((item) => item.toiletId === toilet.id);
              return (
                <button
                  className={cn("toilet-option", toilet.id === picked && "is-selected")}
                  type="button"
                  key={toilet.id}
                  onClick={() => setPicked(toilet.id)}
                >
                  <span className="toilet-option__emoji">🚽</span>
                  <span className="toilet-option__copy">
                    <strong>{toilet.name}</strong>
                    <span>
                      {toilet.landmark} · {toilet.distance}m{bond ? ` · Lv.${bond.level} 坑位关系` : ""}
                    </span>
                  </span>
                  <span className="toilet-option__radio" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="modal-section">
          <h3>坑位打分（用 💩 代替星星）</h3>
          <div className="poop-picker">
            <div className="poop-picker__buttons" role="group" aria-label="评分">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  className={value <= rating ? "is-on" : ""}
                  type="button"
                  key={value}
                  aria-label={`${value} 坨`}
                  onClick={() => setRating(value)}
                >
                  💩
                </button>
              ))}
            </div>
            <small>{POOP_LABELS[rating]}</small>
          </div>
        </div>

        <div className="modal-section">
          <h3>贴几个标签</h3>
          <div className="tag-picker">
            {CHECKIN_TAGS.map((tag) => (
              <button
                type="button"
                key={tag}
                className={tags.includes(tag) ? "is-selected" : ""}
                onClick={() => toggleTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <div className="modal-section">
          <h3>
            说点什么 <em style={{ fontWeight: 500, color: "#9c8a72" }}>（选填，10 字以上完成任务）</em>
          </h3>
          <textarea
            className="modal-textarea"
            maxLength={300}
            placeholder="比如：干净、有纸、镜子亮，唯一缺点是香得像酒店大堂…"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </div>

        <p className="form-error" role="alert">
          {error}
        </p>
        <div className="modal-actions">
          <button className="ghost-button" type="button" onClick={close}>
            先不拉了
          </button>
          <button className="primary-button" type="submit" disabled={busy || !picked}>
            {busy ? "写入 Gin 数据库…" : "完成打卡"} <Icon name="arrow-right" />
          </button>
        </div>
      </form>
    </Sheet>
  );
}

export function PetShopModal() {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const { run, pending } = useTask();
  if (!profile) return null;
  const pet = profile.pet;

  const buy = (itemId: string) =>
    run(itemId, async () => {
      const response = await api.petShop(itemId);
      applyAction(response);
    });

  return (
    <Sheet title="壳壳小卖部" subtitle="便便币只能通过坑位打卡获得；每个坑位每天结算一次。" className="modal-sheet--petshop">
      <div className="pet-wallet pet-wallet--modal">
        <span>
          💩币 <strong>{pet.points}</strong>
        </span>
        <span>
          今日已赚 <b>+{pet.dailyEarned}</b>
        </span>
        <span>库存 {pet.inventory.snack + pet.inventory.toy + pet.inventory.bubble}</span>
      </div>
      <div className="pet-shop-grid">
        {PET_ITEMS.map((item) => {
          const stock = pet.inventory[item.id as keyof typeof pet.inventory] ?? 0;
          return (
            <div className="pet-shop-item" key={item.id}>
              <span className="pet-shop-item__icon">{item.icon}</span>
              <div>
                <strong>{item.name}</strong>
                <p>{item.desc}</p>
                <span>
                  库存 ×{stock} · 售价 {item.cost} 💩币
                </span>
              </div>
              <button
                className="pet-shop-buy"
                type="button"
                disabled={pet.points < item.cost || pending === item.id}
                onClick={() => buy(item.id)}
              >
                {pending === item.id ? "兑换中" : "兑换"}
              </button>
            </div>
          );
        })}
      </div>
      <div className="pet-shop-note">
        <strong>怎么赚便便币？</strong>
        <p>
          在同一个厕所打卡：每日第一次结算会获得 1–3 枚便便币。连续天数 ≥3 天、坑位亲密度到 Lv.3 后会有额外加成。
        </p>
      </div>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          回去看壳壳
        </button>
      </div>
    </Sheet>
  );
}

export function RenamePetModal() {  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const [name, setName] = useState(profile?.pet.name ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!profile) return null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || name.trim().length > 8) {
      setError("名字要 1–8 个字。");
      return;
    }
    setBusy(true);
    try {
      const response = await api.renamePet(name.trim());
      applyAction(response, { close: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "改名失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title="给壳壳改名" subtitle="1–8 个字，别叫它“屎”就行。">
      <form onSubmit={submit}>
        <label className="field" htmlFor="petName">
          <span className="field__label">宠物名</span>
          <span className="field__box">
            <Icon name="edit" />
            <input id="petName" type="text" maxLength={8} value={name} onChange={(event) => setName(event.target.value)} required />
          </span>
        </label>
        <p className="form-error" role="alert">
          {error}
        </p>
        <div className="modal-actions">
          <button className="ghost-button" type="button" onClick={close}>
            取消
          </button>
          <button className="primary-button" type="submit" disabled={busy}>
            保存名字 <Icon name="check" />
          </button>
        </div>
      </form>
    </Sheet>
  );
}

export function PetStageModal({ stage: stageNumber }: { stage: number }) {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const stage = PET_STAGES.find((item) => item.stage === stageNumber);
  if (!profile || !stage) return null;
  const current = profile.pet.stage.stage;

  return (
    <Sheet title={stage.name} subtitle={`壳壳成长图鉴 · STAGE ${stage.stage}`}>
      <div className="pet-stage-modal">
        <img src={assetUrl(stage.image)} alt={stage.name} />
        <h3>{stage.subtitle}</h3>
        <p>{stage.desc}</p>
        <div className="pet-stage-modal__meta">
          <span>
            解锁成长值 <b>{stage.threshold}</b>
          </span>
          <span>{stage.next ? `下一阶段 ${stage.next}` : "已封顶"}</span>
        </div>
        <span className="pet-stage-modal__badge">{stage.stage <= current ? "已解锁" : "未解锁"}</span>
      </div>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          {stage.stage === current ? "正在陪它" : "继续养壳壳"}
        </button>
      </div>
    </Sheet>
  );
}

export function LevelUpModal({ level }: { level: LevelUpData }) {
  const close = useModalStore((state) => state.close);
  const avatar = AVATARS.find((item) => item.level === level.level);

  useEffect(() => {
    burstConfetti();
  }, []);

  return (
    <Sheet title={`Lv.${level.level} ${level.title}`} subtitle="头衔突破 · 奶蛙替你冲了一次水" className="modal-sheet--levelup">
      <div className="levelup-hero">
        <span className="levelup-rays" />
        {avatar ? (
          <img
            src={assetUrl(avatar.img)}
            alt={avatar.name}
            className={cn("levelup-image", avatar.cutout ? "is-cutout" : "is-photo")}
          />
        ) : (
          <span className="levelup-emoji">{level.icon}</span>
        )}
        <span className="levelup-lv">LV.{level.level}</span>
      </div>
      <div className="levelup-copy">
        <span className="eyebrow">LEVEL UP · 新头衔已佩戴</span>
        <h3>{level.title}</h3>
        <p>{level.desc}</p>
        <div className="levelup-perk">
          <Icon name="sparkle" />
          <span>{level.perk}</span>
        </div>
        {avatar ? <p className="levelup-unlock">新形象「{avatar.name}」已加入图鉴，可在「生活」里设为头像。</p> : null}
      </div>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          继续抽象 <Icon name="arrow-right" />
        </button>
      </div>
    </Sheet>
  );
}

export function WelcomeModal() {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const zodiac = useMemo(() => profile?.zodiac ?? null, [profile]);
  if (!profile) return null;

  return (
    <Sheet title="厕神降临" subtitle="NAIWA · 新厕友欢迎仪式" className="modal-sheet--welcome">
      <div className={cn("welcome-scene", zodiac && "is-zodiac")}>
        <img
          src={zodiac ? assetUrl(zodiac.image) : "/assets/images/frog-angel-card.webp"}
          alt="生肖奶蛙"
          className={zodiac ? "is-zodiac" : ""}
        />
        <span className="welcome-halo" />
        <p>{zodiac ? `“${zodiac.chen}奶蛙，报到。”` : "“神降临了。准备好拉屎了吗？”"}</p>
      </div>
      <div className="welcome-copy">
        <p>从今天起，你将在奶蛙的注视下寻找前湖的每一个坑位。记得：</p>
        <ul>
          <li>有纸时，不要声张；没纸时，立刻广播。</li>
          <li>评价可以抽象，但坐标必须真实。</li>
          <li>头衔积分越高，能解锁的奶蛙和奶屎越多。</li>
          <li>同一个厕所坚持打卡，坑位亲密度会产出便便币，给壳壳换口粮。</li>
        </ul>
      </div>
      <div className="modal-actions">
        <button className="primary-button" type="button" onClick={close}>
          接受神谕，开始找厕所 <Icon name="arrow-right" />
        </button>
      </div>
    </Sheet>
  );
}
