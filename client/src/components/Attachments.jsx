import { formatSize } from "../lib/format";
import { thumbnail } from "../lib/upload";
import { FileIcon } from "./icons";

// Pictures and files of a message. Both open in a new tab.
export default function Attachments({ attachments }) {
  const images = attachments.filter((file) => file.kind === "image");
  const files = attachments.filter((file) => file.kind !== "image");
  // The height is fixed, so the messages below don't jump when a picture finishes loading.
  const height = images.length > 1 ? "h-36" : "h-56";

  return (
    <div className="mt-1.5 space-y-2">
      {images.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {images.map((file) => (
            <li key={file.url} className="max-w-full">
              <a href={file.url} target="_blank" rel="noreferrer" title={file.name} className="block rounded-xl">
                <img
                  src={thumbnail(file.url, 1200, 640)}
                  alt={file.name}
                  className={`max-w-full min-w-16 rounded-xl border border-line bg-raised object-scale-down text-sm text-ink-soft ${height}`}
                />
              </a>
            </li>
          ))}
        </ul>
      ) : null}

      {files.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {files.map((file) => (
            <li key={file.url} className="max-w-full">
              <a
                href={file.url}
                target="_blank"
                rel="noreferrer"
                title={file.name}
                className="flex w-72 max-w-full items-center gap-3 rounded-xl border border-line px-3 py-2 hover:bg-raised"
              >
                <span className="text-link">
                  <FileIcon size={24} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{file.name}</span>
                  <span className="block text-sm text-ink-soft">{formatSize(file.size)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
