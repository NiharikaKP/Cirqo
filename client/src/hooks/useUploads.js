import axios from "axios";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { fileDrafts } from "../lib/drafts";
import { checkFile, fileKind, MAX_FILES, thumbnail, uploadFile } from "../lib/upload";

let nextId = 1;

// The files waiting in the composer of one channel. Uploading starts as soon as a file is added.
// Each one: { id, name, kind, preview, progress, attachment }. attachment is null until it's uploaded.
export function useUploads(channelId) {
  const [files, setFiles] = useState(() => (fileDrafts.get(channelId) || []).map(fromAttachment));
  const filesRef = useRef(files); // always the newest list, also inside callbacks that run later
  const aborts = useRef(new Map()); // id → AbortController of a running upload

  // Every change goes through here, so the draft and the screen never differ.
  function update(list) {
    filesRef.current = list;
    fileDrafts.set(channelId, attachmentsOf(list));
    setFiles(list);
  }

  function patch(id, changes) {
    update(filesRef.current.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }

  function add(newFiles) {
    for (const file of newFiles) {
      const problem = checkFile(file);
      if (filesRef.current.length >= MAX_FILES) {
        toast.error(`A message can have at most ${MAX_FILES} files`);
        return;
      }
      if (problem) toast.error(problem);
      else upload(file);
    }
  }

  async function upload(file) {
    const id = nextId++;
    const kind = fileKind(file);
    const controller = new AbortController();
    aborts.current.set(id, controller);
    // An object URL shows the picture from the user's own disk while it is still uploading.
    const preview = kind === "image" ? URL.createObjectURL(file) : null;
    update([...filesRef.current, { id, name: file.name, kind, preview, progress: 0, attachment: null }]);

    try {
      const attachment = await uploadFile(file, {
        signal: controller.signal,
        onProgress: (progress) => patch(id, { progress }),
      });
      patch(id, { attachment });
    } catch (error) {
      if (axios.isCancel(error)) return; // removed by the user, or they left the channel
      remove(id);
      toast.error(`${file.name} was not uploaded. ${error.message}`);
    } finally {
      aborts.current.delete(id);
    }
  }

  function remove(id) {
    aborts.current.get(id)?.abort();
    const file = filesRef.current.find((item) => item.id === id);
    if (file) releasePreview(file);
    update(filesRef.current.filter((item) => item.id !== id));
  }

  // After sending. Returns the attachments, so they can be put back if sending fails.
  function take() {
    const attachments = attachmentsOf(filesRef.current);
    filesRef.current.forEach(releasePreview);
    update([]);
    return attachments;
  }

  function putBack(attachments) {
    update([...attachments.map(fromAttachment), ...filesRef.current]);
  }

  // Leaving the channel cancels what is still uploading. Finished files stay in the draft.
  useEffect(() => {
    const running = aborts.current;
    return () => {
      for (const controller of running.values()) controller.abort();
      filesRef.current.forEach(releasePreview);
    };
  }, []);

  const uploading = files.some((item) => !item.attachment);
  return { files, uploading, add, remove, take, putBack };
}

function attachmentsOf(files) {
  return files.filter((item) => item.attachment).map((item) => item.attachment);
}

function fromAttachment(attachment) {
  const { name, kind, url } = attachment;
  const preview = kind === "image" ? thumbnail(url, 160, 160) : null;
  return { id: nextId++, name, kind, preview, progress: 100, attachment };
}

// Object URLs keep the whole picture in memory until we let go of them.
function releasePreview(file) {
  if (file.preview?.startsWith("blob:")) URL.revokeObjectURL(file.preview);
}
