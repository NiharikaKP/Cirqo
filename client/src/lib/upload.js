import axios from "axios";

const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD;
const PRESET = import.meta.env.VITE_CLOUDINARY_PRESET;

export const MAX_FILES = 10;
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB, the server checks the same limit

// Pictures that every browser can show. Anything else (also SVG and HEIC) becomes a file to open.
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif"];

export function fileKind(file) {
  return IMAGE_TYPES.includes(file.type) ? "image" : "file";
}

// Returns a sentence about what is wrong with the file, or "" if it can be uploaded.
export function checkFile(file) {
  if (file.size === 0) return `${file.name} is empty`;
  if (file.size > MAX_SIZE) return `${file.name} is larger than 10 MB`;
  return "";
}

// Sends the file straight from the browser to Cloudinary, so it never passes through our server.
// The "unsigned preset" allows this without a secret key. Returns what a message attachment needs.
export async function uploadFile(file, { onProgress, signal }) {
  if (!CLOUD || !PRESET) throw new Error("File uploads are not set up");

  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", PRESET);

  const kind = fileKind(file);
  // "raw" = Cloudinary stores the file as it is, without trying to read it as a picture.
  const type = kind === "image" ? "image" : "raw";
  try {
    // Plain axios and not our api: Cloudinary must not receive the user's login token.
    const { data } = await axios.post(`https://api.cloudinary.com/v1_1/${CLOUD}/${type}/upload`, form, {
      signal,
      onUploadProgress: ({ progress = 0 }) => onProgress(Math.round(progress * 100)),
    });
    return { url: data.secure_url, name: file.name, kind, size: file.size };
  } catch (error) {
    if (axios.isCancel(error)) throw error;
    const reason = error.response?.data?.error?.message;
    throw new Error(reason || "Check your connection and try again");
  }
}

// A smaller version of an uploaded picture. Cloudinary creates it from the parameters in the URL.
// c_limit = shrink to fit, never enlarge. q_auto and f_auto = best quality and format for this browser.
export function thumbnail(url, width, height) {
  return url.replace("/image/upload/", `/image/upload/c_limit,w_${width},h_${height},q_auto,f_auto/`);
}
