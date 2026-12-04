"use client";

import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { forwardRef } from "react";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-fg-inverse hover:bg-accent-hover shadow-sf-glow-cyan border-transparent font-semibold",
  secondary:
    "sf-glass text-fg-primary border-border-strong hover:border-accent hover:bg-elevated font-medium",
  ghost:
    "bg-transparent text-fg-secondary border-transparent hover:bg-elevated hover:text-fg-primary font-medium",
  danger:
    "bg-status-danger-bg text-status-danger border-status-danger/40 hover:border-status-danger font-medium",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-sf-sm",
  md: "h-10 px-4 text-sm gap-2 rounded-sf-md",
  lg: "h-12 px-5 text-base gap-2.5 rounded-sf-md",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    disabled,
    leftIcon,
    rightIcon,
    type = "button",
    className,
    children,
    ...props
  },
  ref,
) {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center border whitespace-nowrap transition-[background-color,border-color,color,transform,opacity] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : leftIcon}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "ghost" | "glass" | "subtle";
  size?: "sm" | "md" | "lg";
  "aria-label": string;
}

const iconVariantClasses: Record<NonNullable<IconButtonProps["variant"]>, string> = {
  ghost:
    "bg-transparent text-fg-secondary border-transparent hover:bg-elevated hover:text-fg-primary",
  glass: "sf-glass text-fg-primary border-border-subtle hover:border-border-strong",
  subtle: "bg-elevated text-fg-primary border-border-subtle hover:border-accent",
};

const iconSizeClasses: Record<NonNullable<IconButtonProps["size"]>, string> = {
  sm: "h-8 w-8 rounded-sf-sm",
  md: "h-9 w-9 rounded-sf-md",
  lg: "h-11 w-11 rounded-sf-md",
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { variant = "ghost", size = "md", type = "button", className, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center border transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.96] disabled:pointer-events-none disabled:opacity-45",
        iconVariantClasses[variant],
        iconSizeClasses[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});
