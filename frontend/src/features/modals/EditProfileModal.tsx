import { useMemo, useState } from "react";

import { api } from "../../shared/api/client";
import { assetUrl } from "../../shared/lib/format";
import { applyAction } from "../../shared/lib/hooks";
import { zodiacFromBirthday } from "../../shared/lib/zodiac";
import { useModalStore } from "../../shared/stores/modal";
import { useSessionStore } from "../../shared/stores/session";
import { Icon, Sheet } from "../../shared/ui/primitives";
import { avatarFor } from "../shared/cards";

export function EditProfileModal() {
  const profile = useSessionStore((state) => state.profile);
  const close = useModalStore((state) => state.close);
  const open = useModalStore((state) => state.open);

  const [nickname, setNickname] = useState(profile?.user.name ?? "");
  const [birthday, setBirthday] = useState(profile?.user.birthday ?? "");
  const [college, setCollege] = useState(profile?.user.college ?? "");
  const [signature, setSignature] = useState(profile?.user.signature ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const zodiac = useMemo(() => zodiacFromBirthday(birthday), [birthday]);

  if (!profile) return null;
  const avatar = avatarFor(profile.user.avatarId);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (nickname.trim().length < 2 || nickname.trim().length > 12) {
      setError("昵称 2–12 个字。");
      return;
    }
    if (!birthday) {
      setError("生日不能为空，本命奶蛙会迷路。");
      return;
    }
    setBusy(true);
    try {
      const response = await api.updateMe({
        name: nickname.trim(),
        birthday,
        college: college.trim(),
        signature: signature.trim(),
      });
      applyAction(response, { close: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title="编辑资料" subtitle="你的生日决定本命生肖奶蛙，修改后立即重算。">
      <form onSubmit={submit} noValidate>
        <label className="field" htmlFor="editName">
          <span className="field__label">昵称</span>
          <span className="field__box">
            <Icon name="user" />
            <input id="editName" type="text" maxLength={12} value={nickname} onChange={(e) => setNickname(e.target.value)} required />
          </span>
        </label>
        <label className="field" htmlFor="editBirthday">
          <span className="field__label">生日</span>
          <span className="field__box">
            <Icon name="calendar" />
            <input id="editBirthday" type="date" value={birthday} onChange={(e) => setBirthday(e.target.value)} required />
          </span>
        </label>
        <label className="field" htmlFor="editCollege">
          <span className="field__label">学院</span>
          <span className="field__box">
            <Icon name="flag" />
            <input id="editCollege" type="text" maxLength={20} value={college} placeholder="比如：信息工程学院" onChange={(e) => setCollege(e.target.value)} />
          </span>
        </label>
        <label className="field" htmlFor="editSignature">
          <span className="field__label">个性签名</span>
          <span className="field__box">
            <Icon name="edit" />
            <input id="editSignature" type="text" maxLength={60} value={signature} onChange={(e) => setSignature(e.target.value)} />
          </span>
        </label>

        <div className="zodiac-preview zodiac-preview--edit" hidden={!zodiac}>
          <span className="zodiac-preview__art">
            {zodiac ? <img src={assetUrl(zodiac.image)} alt={`${zodiac.chen}生肖奶蛙`} /> : null}
          </span>
          <div>
            <span className="eyebrow">YOUR ZODIAC NAIWA</span>
            <strong>{zodiac ? `${zodiac.name} · ${zodiac.chen}` : "等待生日"}</strong>
            <p>{zodiac?.trait}</p>
          </div>
          <span className="zodiac-preview__stamp">{zodiac ? zodiac.chen.slice(-1) : "?"}</span>
        </div>

        <div className="avatar-edit-row">
          <span className="avatar-edit-row__preview">
            <img className={avatar.cutout ? "" : "is-photo"} src={assetUrl(avatar.img)} alt={avatar.name} />
          </span>
          <div>
            <strong>当前形象：{avatar.name}</strong>
            <p>想换形象？去「生活 · 形象图鉴」解锁更多抽象形态。</p>
            <button type="button" className="text-link" onClick={() => open("avatarGallery")}>
              打开图鉴
            </button>
          </div>
        </div>

        <p className="form-error" role="alert">
          {error}
        </p>
        <div className="modal-actions">
          <button className="ghost-button" type="button" onClick={close}>
            取消
          </button>
          <button className="primary-button" type="submit" disabled={busy}>
            {busy ? "保存中…" : "保存资料"} <Icon name="check" />
          </button>
        </div>
      </form>
    </Sheet>
  );
}
