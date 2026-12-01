const STYLES = {
  primary: "bg-accent text-on-accent enabled:hover:bg-accent-hover",
  quiet: "border border-line enabled:hover:bg-raised",
  danger: "border border-danger text-danger enabled:hover:bg-danger/10",
};

export default function Button({ variant = "primary", className = "", ...props }) {
  return (
    <button
      type="button"
      className={`press shrink-0 rounded-full px-5 py-2 font-semibold disabled:opacity-60 ${STYLES[variant]} ${className}`}
      {...props}
    />
  );
}

// A button that is only an icon. The label is its tooltip and what screen readers say.
export function IconButton({ label, className = "", ...props }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={`shrink-0 rounded-lg p-2 text-ink-soft hover:bg-raised hover:text-ink ${className}`}
      {...props}
    />
  );
}
