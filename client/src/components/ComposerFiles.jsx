import { CloseIcon, FileIcon } from "./icons";

// The files that will be sent with the next message, above the text box.
export default function ComposerFiles({ files, onRemove }) {
  if (files.length === 0) return null;

  return (
    <ul className="flex max-h-44 flex-wrap gap-2 overflow-y-auto p-1.5 pb-2.5">
      {files.map((file) => (
        <li
          key={file.id}
          className="relative flex h-14 w-52 max-w-full items-center gap-2.5 overflow-hidden rounded-2xl bg-raised pr-1 pl-2"
        >
          {file.preview ? (
            <img src={file.preview} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
          ) : (
            <span className="flex size-10 shrink-0 items-center justify-center text-link">
              <FileIcon size={24} />
            </span>
          )}
          <span className="min-w-0 flex-1 text-sm">
            <span title={file.name} className="block truncate">
              {file.name}
            </span>
            <span className="block text-ink-soft">{describe(file)}</span>
          </span>
          <button
            type="button"
            title="Remove"
            aria-label={`Remove ${file.name}`}
            onClick={() => onRemove(file.id)}
            className="shrink-0 rounded-full p-1.5 text-ink-soft hover:text-ink"
          >
            <CloseIcon size={16} />
          </button>
          {file.attachment ? null : (
            <span
              aria-hidden="true"
              style={{ scale: `${file.progress / 100} 1` }}
              className="upload-bar absolute bottom-0 left-0 h-1 w-full origin-left bg-accent"
            />
          )}
        </li>
      ))}
    </ul>
  );
}

function describe({ attachment, progress }) {
  if (attachment) return "Ready to send";
  // All bytes are sent, but Cloudinary has not answered yet.
  return progress === 100 ? "Almost done…" : `Uploading ${progress}%`;
}
