export function safePlaceText(value, fallback) {
  if (value == null) return fallback;

  const text = String(value).trim();
  if (!text || text.toLowerCase() === "null" || text.toLowerCase() === "undefined") {
    return fallback;
  }

  return text;
}
