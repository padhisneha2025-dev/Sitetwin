import type React from "react";

export interface GlassPanelProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  className?: string;
  interactive?: boolean;
}

export function GlassPanel({
  children,
  title,
  subtitle,
  className = "",
  interactive = false,
}: GlassPanelProps) {
  const interactiveClasses = interactive
    ? "transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--st-accent)] focus-within:border-[var(--st-accent)]"
    : "";

  return (
    <section
      className={`st-glass relative focus-within:z-30 rounded-xl p-5 ${interactiveClasses} ${className}`.trim()}
      style={{ color: "var(--st-text)" }}
    >
      {(title || subtitle) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && (
              <h3 className="text-base font-semibold tracking-tight" style={{ color: "var(--st-text)" }}>
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs" style={{ color: "var(--st-text-muted)" }}>
                {subtitle}
              </p>
            )}
          </div>
          <span
            aria-hidden="true"
            className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: "var(--st-accent)" }}
          />
        </header>
      )}
      <div>{children}</div>
    </section>
  );
}

export default GlassPanel;
