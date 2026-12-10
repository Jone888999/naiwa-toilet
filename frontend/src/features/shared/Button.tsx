import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "../../shared/lib/format";
import { Icon } from "../../shared/ui/primitives";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost" | "mini-ghost";
  icon?: string;
  loading?: boolean;
  children?: ReactNode;
}

const VARIANTS: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "primary-button",
  ghost: "ghost-button",
  "mini-ghost": "mini-ghost-button",
};

export function Button({
  variant = "primary",
  icon,
  loading = false,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(VARIANTS[variant], className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <span className="button-loader-dot" aria-hidden="true" /> : null}
      {children}
      {icon ? <Icon name={icon} /> : null}
    </button>
  );
}
