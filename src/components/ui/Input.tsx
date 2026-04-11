import { InputHTMLAttributes, forwardRef, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  description?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  containerClassName?: string;
  labelClassName?: string;
  py?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      error,
      description,
      required,
      id,
      leftIcon,
      rightIcon,
      containerClassName,
      labelClassName,
      py = "py-3",
      ...props
    },
    ref,
  ) => {
    const hasLabelOrDescription = Boolean(label || description);

    return (
      <div className={cn("w-full", containerClassName)}>
        {label && (
          <label
            htmlFor={id}
            className={cn(
              "block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1",
              labelClassName,
            )}
          >
            {label} {required && <span className="text-red-500">*</span>}
          </label>
        )}
        {description && (
          <p className="mb-2 text-[10px] text-muted ml-1 leading-relaxed">{description}</p>
        )}
        <div className={cn("relative", hasLabelOrDescription && "mt-1")}>
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={id}
            required={required}
            className={cn(
              "block w-full rounded-xl border border-card-border bg-card px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground focus:border-foreground sm:text-sm font-medium transition-all outline-none",
              py,
              leftIcon && "pl-11",
              rightIcon && "pr-11",
              error && "border-red-500 focus:ring-red-500/20",
              className,
            )}
            {...props}
          />
          {rightIcon && (
            <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-muted">
              {rightIcon}
            </div>
          )}
        </div>
        {error && (
          <p className="mt-1.5 ml-1 text-[10px] font-bold text-red-500 uppercase tracking-widest animate-in fade-in slide-in-from-top-1">
            {error}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = "Input";

export { Input };
