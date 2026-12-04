"use client";

interface ChapterFolioProps {
  number: string;
  label: string;
  heading: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
}

export default function ChapterFolio({
  number,
  label,
  heading,
  align = "center",
  tone = "light",
}: ChapterFolioProps) {
  const isLeft = align === "left";
  const isDark = tone === "dark";

  return (
    <div className={isLeft ? "text-left" : "text-center"}>
      <div
        data-reveal="fade"
        className={`flex items-center gap-3 ${
          isLeft ? "justify-start" : "justify-center"
        }`}
      >
        <span
          className="font-display text-sm font-semibold tabular-nums"
          style={{ color: isDark ? "var(--primary-light)" : "var(--accent-ink)" }}
        >
          Bab {number}
        </span>
        <span
          aria-hidden="true"
          className="inline-block h-px w-10"
          style={{
            backgroundColor: isDark
              ? "var(--primary-light)"
              : "var(--primary)",
          }}
        />
        <span
          className="font-body text-sm"
          style={{
            color: isDark ? "var(--cover-ink-muted)" : "var(--ink-muted)",
          }}
        >
          {label}
        </span>
      </div>

      <div className="mt-3 overflow-hidden">
        <h2
          data-reveal="mask"
          data-reveal-delay="80"
          className="display-heading font-semibold"
          style={{
            fontSize: "clamp(2.15rem, 5vw, 3.75rem)",
            color: isDark ? "var(--cover-text)" : "var(--ink-strong)",
          }}
        >
          {heading}
        </h2>
      </div>
    </div>
  );
}
