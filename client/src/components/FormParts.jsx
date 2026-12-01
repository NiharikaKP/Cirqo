import { useId, useState } from "react";

const inputStyle =
  "w-full rounded-xl border border-line bg-raised px-4 py-3 outline-none focus:border-accent focus:ring-2 focus:ring-accent/25";

export function TextField({ label, hint, ...inputProps }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <input id={id} className={inputStyle} aria-describedby={hint ? `${id}-hint` : undefined} {...inputProps} />
      {hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-soft">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function PasswordField({ label, hint, ...inputProps }) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className={`${inputStyle} pr-18`}
          aria-describedby={hint ? `${id}-hint` : undefined}
          {...inputProps}
        />
        <button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible((current) => !current)}
          className="absolute inset-y-1 right-1 rounded-lg px-3 text-sm font-medium text-ink-soft hover:text-ink"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-soft">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

// role="alert" makes screen readers read the message as soon as it appears.
export function FormError({ message }) {
  return message ? (
    <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-danger">
      {message}
    </p>
  ) : null;
}

export function SubmitButton({ busy, busyText, children }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="w-full rounded-full bg-accent py-3 font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-70"
    >
      {busy ? busyText : children}
    </button>
  );
}
