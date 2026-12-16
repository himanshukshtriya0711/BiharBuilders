import type { ElementType } from "react";

/** Splits text into masked letters on the server, and keeps it readable to assistive tech. */
export function Letters({
  text,
  as: Tag = "h2",
  className = "",
}: {
  text: string;
  as?: ElementType;
  className?: string;
}) {
  return (
    <Tag className={className} aria-label={text} role={Tag === "p" || Tag === "div" ? "text" : undefined}>
      {text.split(" ").map((word, i) => (
        <span key={i} aria-hidden="true">
          <span className="w">
            {[...word].map((c, j) => (
              <span key={j} className="c">
                {c}
              </span>
            ))}
          </span>{" "}
        </span>
      ))}
    </Tag>
  );
}
