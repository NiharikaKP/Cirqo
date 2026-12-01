import Avatar from "./Avatar";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

// A small real-looking conversation, followed by what "Catch me up" makes of it.
const MISSED = [
  { name: "Aarav Mehta", text: "Review got moved, it's Friday at 11 now" },
  { name: "Riya Sharma", text: "ok tight. I'll take rate limiting" },
  { name: "Kabir Khan", text: "uploads done by Wednesday, going with Cloudinary" },
];

const SUMMARY = [
  "The review moved to Friday at 11.",
  "Riya is doing rate limiting, Kabir has uploads by Wednesday.",
  "Files will be stored on Cloudinary.",
];

// Shared frame for Login and Register: form on the left, product preview on the right.
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-full lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center gap-2.5">
          <Logo size={30} animated />
          <span className="font-display text-2xl font-bold">Cirqo</span>
          <div className="-mr-2.5 ml-auto">
            <ThemeToggle />
          </div>
        </div>

        <div className="my-auto w-full max-w-sm py-10">
          <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 mb-8 text-ink-soft">{subtitle}</p>
          {children}
        </div>
      </main>

      <aside className="midnight-glow hidden px-12 py-16 lg:flex lg:flex-col lg:justify-center xl:px-20">
        <div className="max-w-lg">
          <h2 className="text-5xl leading-[1.05] font-semibold tracking-tight text-balance">
            Miss a day. Catch up in a minute.
          </h2>

          <ul className="mt-12 space-y-4">
            {MISSED.map((message) => (
              <li key={message.name} className="flex items-start gap-3">
                <Avatar name={message.name} size={34} />
                <div>
                  <p className="text-sm font-semibold">{message.name}</p>
                  <p>{message.text}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-8 rounded-3xl rounded-tl-md bg-ai px-6 py-5 text-on-ai">
            <p className="font-display text-lg font-semibold">Catch me up</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {SUMMARY.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
    </div>
  );
}
