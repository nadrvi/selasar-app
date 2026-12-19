export default function TextSplit({
  text,
  mode = "word",
  className = "",
  stagger = 45,
}) {
  const parts = mode === "char" ? Array.from(text) : text.split(" ");
  let globalIndex = 0;

  return (
    <span className={`text-split ${className}`} aria-label={text}>
      {parts.map((part, index) => {
        const element =
          mode === "char" ? (
            <span
              key={`${part}-${index}`}
              className={part === " " ? "text-split-char text-split-char--space" : "text-split-char"}
              style={{ "--text-index": globalIndex++ }}
              aria-hidden="true"
            >
              {part === " " ? "\u00A0" : part}
            </span>
          ) : (
            <span
              key={`${part}-${index}`}
              className="text-split-word"
              style={{ "--text-index": globalIndex++ }}
              aria-hidden="true"
            >
              {part}
            </span>
          );

        if (mode === "char") return element;
        return (
          <span key={`word-${part}-${index}`} className="contents">
            {element}
            {index < parts.length - 1 ? " " : null}
          </span>
        );
      })}
      <style>{`
        .text-split { --text-stagger: ${stagger}ms; }
      `}</style>
    </span>
  );
}
