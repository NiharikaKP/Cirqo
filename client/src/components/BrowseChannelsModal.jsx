import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../lib/api";
import { useWorkspaceStore } from "../store/workspaceStore";
import Button from "./Button";
import { FormError } from "./FormParts";
import { ChannelIcon } from "./icons";
import Modal from "./Modal";

export default function BrowseChannelsModal({ onClose, onCreate }) {
  const channels = useWorkspaceStore((state) => state.channels);
  const refresh = useWorkspaceStore((state) => state.refresh);
  const joinChannel = useWorkspaceStore((state) => state.joinChannel);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  // Someone may have created a channel since we loaded the list.
  useEffect(() => {
    refresh();
  }, [refresh]);

  async function join(channelId) {
    setError("");
    setBusyId(channelId);
    try {
      await joinChannel(channelId);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setBusyId(null);
  }

  return (
    <Modal title="Browse channels" onClose={onClose}>
      <FormError message={error} />
      <ul className="-mx-3 mb-5 max-h-80 overflow-y-auto">
        {channels.map((channel) => (
          <li key={channel._id} className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-raised">
            <Link
              to={`/w/${channel.workspaceId}/${channel._id}`}
              onClick={onClose}
              className="min-w-0 flex-1"
            >
              <span className="flex items-center gap-2">
                <ChannelIcon type={channel.type} />
                <span className="truncate font-medium">{channel.name}</span>
              </span>
              <span className="text-sm text-ink-soft">
                {channel.memberCount === 1 ? "1 member" : `${channel.memberCount} members`}
              </span>
            </Link>
            {channel.isMember ? (
              <span className="text-sm text-ink-soft">Joined</span>
            ) : (
              <Button
                variant="quiet"
                disabled={busyId === channel._id}
                aria-label={`Join ${channel.name}`}
                onClick={() => join(channel._id)}
              >
                Join
              </Button>
            )}
          </li>
        ))}
      </ul>
      <Button onClick={onCreate} className="w-full py-3">
        Create a channel
      </Button>
    </Modal>
  );
}
