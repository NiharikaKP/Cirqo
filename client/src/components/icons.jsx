// Small line icons. They take the text color of the element around them.
function Icon({ size = 18, children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}

export const PlusIcon = (props) => (
  <Icon {...props}>
    <path d="M9 3.5v11M3.5 9h11" />
  </Icon>
);

export const CloseIcon = (props) => (
  <Icon {...props}>
    <path d="m4.5 4.5 9 9M13.5 4.5l-9 9" />
  </Icon>
);

export const MenuIcon = (props) => (
  <Icon {...props}>
    <path d="M2.5 4.5h13M2.5 9h13M2.5 13.5h13" />
  </Icon>
);

export const SearchIcon = (props) => (
  <Icon {...props}>
    <circle cx="8" cy="8" r="5" />
    <path d="m11.8 11.8 3.7 3.7" />
  </Icon>
);

export const InviteIcon = (props) => (
  <Icon {...props}>
    <circle cx="7" cy="6" r="3" />
    <path d="M1.8 15.5c.4-3 2.4-4.7 5.2-4.7s4.8 1.7 5.2 4.7M14 5.5v5M11.5 8h5" />
  </Icon>
);

export const LogoutIcon = (props) => (
  <Icon {...props}>
    <path d="M7 2.5H4a1.5 1.5 0 0 0-1.5 1.5v10A1.5 1.5 0 0 0 4 15.5h3M11.5 12.5 15 9l-3.5-3.5M15 9H7" />
  </Icon>
);

export const ArrowDownIcon = (props) => (
  <Icon {...props}>
    <path d="M9 3.5v11M4.5 10 9 14.5l4.5-4.5" />
  </Icon>
);

export const LockIcon = (props) => (
  <Icon {...props}>
    <rect x="3" y="8" width="12" height="7.5" rx="2" />
    <path d="M5.8 8V5.8a3.2 3.2 0 0 1 6.4 0V8" />
  </Icon>
);

// In front of every channel name: "#" = public, lock = private.
export function ChannelIcon({ type, size = 15 }) {
  if (type !== "private") return <span aria-hidden="true">#</span>;
  return (
    <>
      <LockIcon size={size} />
      <span className="sr-only">Private channel</span>
    </>
  );
}
