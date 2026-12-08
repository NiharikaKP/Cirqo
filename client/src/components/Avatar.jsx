// Dark enough for white text on every one of them.
const COLORS = ["#0f6b6d", "#8a4b12", "#7a3b69", "#2f5d9b", "#4d6b1f", "#9b3d3d"];

// The same name always gets the same colour.
function colorFor(name) {
  let sum = 0;
  for (const char of name) sum += char.codePointAt(0);
  return COLORS[sum % COLORS.length];
}

// "Riya Sharma" → "RS", "Riya" → "R"
function initials(name) {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1] : "";
  return [words[0], last].map((word) => Array.from(word)[0] || "").join("").toUpperCase();
}

export default function Avatar({ name = "", url, size = 36 }) {
  const style = { width: size, height: size, fontSize: size * 0.38 };

  if (url) {
    // no-referrer: Google profile pictures sometimes refuse to load when they see where the request came from.
    return <img src={url} alt="" referrerPolicy="no-referrer" style={style} className="shrink-0 rounded-full object-cover" />;
  }

  return (
    <span
      aria-hidden="true"
      style={{ ...style, backgroundColor: colorFor(name) }}
      className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white select-none"
    >
      {initials(name)}
    </span>
  );
}
