import { ButtonHTMLAttributes, forwardRef, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "light"
  | "danger"
  | "warning"
  | "outline"
  | "ghost"
  | "ghost-danger";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon";
export type ButtonTracking = "tighter" | "tight" | "normal" | "wide" | "wider" | "widest";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isUppercase?: boolean;
  tracking?: ButtonTracking;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isUppercase = true,
      tracking = "widest",
      isLoading,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref,
  ) => {
    const variants = {
      primary:
        "bg-black dark:bg-neutral-800 text-white shadow-xl hover:bg-neutral-800 dark:hover:bg-neutral-700 hover:scale-[1.02] active:scale-[0.98]",
      secondary:
        "bg-neutral-100 dark:bg-neutral-900 text-foreground border border-card-border hover:bg-neutral-200 dark:hover:bg-neutral-800 active:scale-95",
      light:
        "bg-card text-foreground border border-card-border shadow-sm hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all active:scale-95",
      danger:
        "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/50 hover:bg-red-100 dark:hover:bg-red-950/50",
      warning:
        "bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-500 border border-orange-200 dark:border-orange-500/30 hover:bg-orange-100 dark:hover:bg-orange-500/20 hover:scale-[1.02] active:scale-[0.98]",
      outline:
        "bg-transparent border border-card-border hover:bg-neutral-50 dark:hover:bg-neutral-900",
      ghost:
        "bg-transparent hover:bg-neutral-100 dark:hover:bg-neutral-900 text-muted hover:text-foreground",
      "ghost-danger":
        "bg-neutral-100 dark:bg-neutral-900 text-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 border border-card-border hover:border-red-200 dark:hover:border-red-900/50",
    };

    const sizes = {
      xs: "px-2.5 py-1.5 text-[10px] font-black",
      sm: "px-4 py-2 text-[10px] font-black",
      md: "px-6 py-3 text-sm font-bold",
      lg: "px-8 py-4 text-base font-black",
      icon: "p-2",
    };

    const trackingClasses = {
      tighter: "tracking-tighter",
      tight: "tracking-tight",
      normal: "tracking-normal",
      wide: "tracking-wide",
      wider: "tracking-wider",
      widest: "tracking-widest",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center rounded-xl cursor-pointer transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed gap-2",
          variants[variant],
          sizes[size],
          isUppercase && "uppercase",
          trackingClasses[tracking],
          className,
        )}
        {...props}
      >
        {isLoading && (
          <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-1" />
        )}
        {!isLoading && leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
        {size === "icon" ? children : <span className="truncate">{children}</span>}
        {!isLoading && rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
      </button>
    );
  },
);

Button.displayName = "Button";

export { Button };
