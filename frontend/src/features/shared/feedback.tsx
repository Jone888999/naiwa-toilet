import type { ReactNode } from "react";

import { Icon } from "../../shared/ui/primitives";

export function SpinnerBlock() {
  return (
    <div className="empty-state" role="status" aria-live="polite">
      <span className="button-loader-dot" aria-hidden="true" />
      <strong>奶蛙正在通厕所…</strong>
      <p>马上就好。</p>
    </div>
  );
}

export function EmptyState({
  emoji,
  title,
  text,
  small = false,
}: {
  emoji: string;
  title: string;
  text: string;
  small?: boolean;
}) {
  return (
    <div className={small ? "empty-state empty-state--small" : "empty-state"}>
      <span>{emoji}</span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

export function SectionLink({
  children,
  onClick,
  icon = "chevron-right",
}: {
  children: ReactNode;
  onClick?: () => void;
  icon?: string | null;
}) {
  return (
    <button className="section-link" type="button" onClick={onClick}>
      {children} {icon ? <Icon name={icon} /> : null}
    </button>
  );
}
