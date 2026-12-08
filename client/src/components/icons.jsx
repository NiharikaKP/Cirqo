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

export const SmileIcon = (props) => (
  <Icon {...props}>
    <circle cx="9" cy="9" r="6.5" />
    <path d="M6 10.7c.7 1.2 1.7 1.8 3 1.8s2.3-.6 3-1.8M6.8 7v.2M11.2 7v.2" />
  </Icon>
);

export const AttachIcon = (props) => (
  <Icon {...props}>
    <path d="m15 8.6-5.6 5.6a3.5 3.5 0 0 1-5-5l5.9-5.9a2.3 2.3 0 0 1 3.3 3.3l-5.6 5.6a1.1 1.1 0 0 1-1.6-1.6l5-5" />
  </Icon>
);

export const EditIcon = (props) => (
  <Icon {...props}>
    <path d="m3 15 .7-3.3L11.8 3.5a1.7 1.7 0 0 1 2.4 0l.3.3a1.7 1.7 0 0 1 0 2.4L6.3 14.3 3 15ZM10.5 5l2.5 2.5" />
  </Icon>
);

export const TrashIcon = (props) => (
  <Icon {...props}>
    <path d="M3 5h12M6.5 5V3.5A1 1 0 0 1 7.5 2.5h3a1 1 0 0 1 1 1V5M4.5 5l.6 9a1.5 1.5 0 0 0 1.5 1.5h4.8a1.5 1.5 0 0 0 1.5-1.5l.6-9" />
  </Icon>
);

export const FileIcon = (props) => (
  <Icon {...props}>
    <path d="M10.5 2.5H5.5A1.5 1.5 0 0 0 4 4v10a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 14 14V6l-3.5-3.5ZM10.5 2.5V6H14" />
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

// Speech bubble: "Reply in thread"
export const ThreadIcon = (props) => (
  <Icon {...props}>
    <path d="M15.5 8.5c0 3.3-2.9 5.8-6.5 5.8-.9 0-1.7-.1-2.5-.4L3 15l.9-2.8C3 11.2 2.5 9.9 2.5 8.5c0-3.3 2.9-5.8 6.5-5.8s6.5 2.5 6.5 5.8Z" />
  </Icon>
);

// Four-pointed stars: AI features
export const SparkleIcon = (props) => (
  <Icon {...props}>
    <path d="M8 2.5 9.3 6.7 13.5 8l-4.2 1.3L8 13.5 6.7 9.3 2.5 8l4.2-1.3L8 2.5ZM14 11.5l.6 1.9 1.9.6-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6.6-1.9Z" />
  </Icon>
);

export const AtIcon = (props) => (
  <Icon {...props}>
    <circle cx="9" cy="9" r="2.8" />
    <path d="M11.8 6.2v3.9a1.9 1.9 0 0 0 3.7.5A6.5 6.5 0 1 0 12.6 14.4" />
  </Icon>
);

// Video camera: the Meet button and meeting cards
export const VideoIcon = (props) => (
  <Icon {...props}>
    <rect x="2" y="4.5" width="10" height="9" rx="2" />
    <path d="m12 8 4-2.3v6.6L12 10" />
  </Icon>
);

// Cirqo Bot's face
export const BotIcon = (props) => (
  <Icon {...props}>
    <rect x="3" y="5.5" width="12" height="9" rx="2.5" />
    <path d="M9 5.5V3M7 9.5v.5M11 9.5v.5M7 12h4" />
  </Icon>
);

// Workspace settings
export const GearIcon = (props) => (
  <Icon {...props}>
    <circle cx="9" cy="9" r="2.3" />
    <path d="M9 2.5v1.8M9 13.7v1.8M15.5 9h-1.8M4.3 9H2.5M13.6 4.4l-1.3 1.3M5.7 12.3l-1.3 1.3M13.6 13.6l-1.3-1.3M5.7 5.7 4.4 4.4" />
  </Icon>
);

// Eye with a line through it: "Only visible to you"
export const EyeOffIcon = (props) => (
  <Icon {...props}>
    <path d="M2.5 9s2.4-4.5 6.5-4.5S15.5 9 15.5 9s-2.4 4.5-6.5 4.5S2.5 9 2.5 9Z" />
    <circle cx="9" cy="9" r="1.8" />
    <path d="m3 15 12-12" />
  </Icon>
);

export const CheckIcon = (props) => (
  <Icon {...props}>
    <path d="m4 9.5 3.2 3L14 5.5" />
  </Icon>
);
