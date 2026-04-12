import { TextareaHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils/cn";

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  description?: string;
  containerClassName?: string;
}

const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ className, label, error, description, required, id, containerClassName, ...props }, ref) => {
    const hasLabelOrDescription = Boolean(label || description);

    return (
      <div className={cn("w-full", containerClassName)}>
        {label && (
          <label
            htmlFor={id}
            className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
          >
            {label} {required && <span className="text-red-500">*</span>}
          </label>
        )}
        {description && (
          <p className="mb-2 text-[10px] text-muted ml-1 leading-relaxed">{description}</p>
        )}
        <div className={cn(hasLabelOrDescription && "mt-1")}>
          <textarea
            ref={ref}
            id={id}
            required={required}
            className={cn(
              "block w-full rounded-xl border border-card-border bg-card py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground focus:border-foreground sm:text-sm font-medium transition-all outline-none resize-none min-h-[100px]",
              error && "border-red-500 focus:ring-red-500/20",
              className,
            )}
            {...props}
          />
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

TextArea.displayName = "TextArea";

export { TextArea };
