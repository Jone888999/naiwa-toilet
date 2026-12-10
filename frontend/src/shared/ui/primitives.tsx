import { useEffect, type ReactNode } from "react";

import { useModalStore } from "../stores/modal";
import { useToastStore } from "../stores/toast";
import { cn } from "../lib/format";
import { AvatarDef } from "../data/catalog";
import { assetUrl } from "../lib/format";
import { SPRITE_SYMBOLS } from "./spriteSymbols";

export function Sprite() {
  return (
    <svg
      className="svg-sprite"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      dangerouslySetInnerHTML={{ __html: SPRITE_SYMBOLS }}
    />
  );
}

export function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <svg className={cn("icon", className)} aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}

export function PoopRating({ rating, max = 5 }: { rating: number; max?: number }) {
  const filled = Math.max(0, Math.min(max, Math.round(Number(rating) || 0)));
  return (
    <span className="poop-rating" role="img" aria-label={`${filled} 坨便便，满分 ${max} 坨`}>
      {Array.from({ length: max }, (_, index) => (
        <span key={index} className={index < filled ? "" : "is-empty"}>
          💩
        </span>
      ))}
    </span>
  );
}

export function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: ReactNode;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function AvatarImage({
  avatar,
  className = "",
  alt,
}: {
  avatar: AvatarDef;
  className?: string;
  alt?: string;
}) {
  return (
    <img
      className={cn(avatar.cutout ? "" : "is-photo", className)}
      src={assetUrl(avatar.img)}
      alt={alt ?? avatar.name}
      loading="lazy"
    />
  );
}

export function Sheet({
  title,
  subtitle,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  className?: string;
  children: ReactNode;
}) {
  const close = useModalStore((state) => state.close);

  useEffect(() => {
    document.body.classList.add("is-modal-open");
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.classList.remove("is-modal-open");
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [close]);

  return (
    <div
      className="modal-layer"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className={cn("modal-sheet", className)} role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div className="modal-grabber" aria-hidden="true" />
        <div className="modal-head">
          <div>
            <h2 id="modalTitle">{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <button className="modal-close" type="button" data-action="close-modal" aria-label="关闭" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ToastHost() {
  const items = useToastStore((state) => state.items);
  return (
    <div className="toast-region" aria-live="polite" aria-atomic="true">
      {items.map((item) => (
        <div className="toast" key={item.id}>
          <span className="toast__emoji" aria-hidden="true">
            {item.emoji}
          </span>
          <span>{item.message}</span>
        </div>
      ))}
    </div>
  );
}
