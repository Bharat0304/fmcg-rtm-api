import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Card = ({ className, ...p }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("rounded-xl border border-line bg-surface shadow-card", className)} {...p} />
);
export const CardHeader = ({ title, description, action }: { title: string; description?: string; action?: ReactNode }) => (
  <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
    <div>
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
    </div>
    {action}
  </div>
);
export const Skeleton = ({ className }: { className?: string }) => (
  <div aria-hidden className={cn("animate-pulse rounded-md bg-subtle", className)} />
);

const badge = cva("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", {
  variants: { tone: { neutral: "bg-subtle text-muted", success: "bg-accent-soft text-accent", warn: "bg-warn-soft text-warn", danger: "bg-danger-soft text-danger" } },
  defaultVariants: { tone: "neutral" },
});
export const Badge = ({ tone, className, ...p }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badge>) => (
  <span className={cn(badge({ tone }), className)} {...p} />
);

const button = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: { primary: "bg-brand text-white hover:bg-[#1c2b44]", outline: "border border-line bg-surface text-ink hover:bg-subtle", ghost: "text-muted hover:bg-subtle hover:text-ink" },
      size: { sm: "h-8 px-3", md: "h-9 px-4", icon: "h-9 w-9" },
    },
    defaultVariants: { variant: "outline", size: "md" },
  },
);
export const Button = ({ variant, size, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof button>) => (
  <button className={cn(button({ variant, size }), className)} {...p} />
);

export const EmptyState = ({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) => (
  <div className="flex flex-col items-center px-6 py-12 text-center">
    <div className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-subtle text-muted">{icon}</div>
    <p className="text-sm font-medium text-ink">{title}</p>
    <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
