// An open ring with a dot about to close the gap: being "caught up" closes the circle.
export default function Logo({ size = 32, animated = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M21.7 6.2A11.3 11.3 0 1 0 27.3 16"
        pathLength="100"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="4.5"
        strokeLinecap="round"
        className={animated ? "draw-ring" : undefined}
      />
      <circle cx="26" cy="10.2" r="3" fill="var(--color-ai)" />
    </svg>
  );
}
