import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import BrowseChannelsModal from "../components/BrowseChannelsModal";
import Button from "../components/Button";
import ChatHeader from "../components/ChatHeader";
import ChatPane from "../components/ChatPane";
import CreateChannelModal from "../components/CreateChannelModal";
import IntegrationsModal from "../components/IntegrationsModal";
import InviteModal from "../components/InviteModal";
import Modal from "../components/Modal";
import NewDmModal from "../components/NewDmModal";
import SearchModal from "../components/SearchModal";
import Sidebar from "../components/Sidebar";
import WorkspaceForms from "../components/WorkspaceForms";
import WorkspaceRail from "../components/WorkspaceRail";
import { useRefreshOnReturn } from "../hooks/useRefreshOnReturn";
import { useTabTitle } from "../hooks/useTabTitle";
import { useWorkspaceStore } from "../store/workspaceStore";

// The main screen: workspace rail | channel sidebar | chat.
export default function WorkspacePage() {
  const { workspaceId, channelId } = useParams();
  const workspace = useWorkspaceStore((state) => state.workspaces.find((item) => item._id === workspaceId));
  const openWorkspace = useWorkspaceStore((state) => state.openWorkspace);
  const [menuOpen, setMenuOpen] = useState(false); // only matters on small screens
  const [modal, setModal] = useState(null); // "invite" | "browse" | "createChannel" | "newDm" | "workspace" | "search" | "integrations" | null

  useTabTitle(channelId);
  useRefreshOnReturn();

  const isMine = Boolean(workspace);
  useEffect(() => {
    if (isMine) openWorkspace(workspaceId);
  }, [isMine, workspaceId, openWorkspace]);

  // Ctrl+K (⌘K on a Mac) opens search from anywhere, like in Slack. Not on top of another dialog.
  useEffect(() => {
    function handleKey(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !event.repeat) {
        event.preventDefault(); // the browser would otherwise focus its own search bar
        setMenuOpen(false);
        setModal((current) => current ?? "search");
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // A wrong link, or a workspace we don't belong to.
  if (!workspace) return <Navigate to="/" replace />;

  const openMenu = () => setMenuOpen(true);
  const closeMenu = () => setMenuOpen(false);
  const closeModal = () => setModal(null);
  // On phones the menu would stay in front of the channel we open from the modal.
  const openModal = (name) => {
    closeMenu();
    setModal(name);
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Phones: slides over the chat. Larger screens: always visible. */}
      <div
        className={`drawer fixed inset-y-0 left-0 z-20 flex md:visible md:static md:translate-x-0 ${
          menuOpen ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <WorkspaceRail onAdd={() => openModal("workspace")} />
        <Sidebar
          workspace={workspace}
          channelId={channelId}
          onNavigate={closeMenu}
          onInvite={() => openModal("invite")}
          onBrowse={() => openModal("browse")}
          onCreateChannel={() => openModal("createChannel")}
          onNewDm={() => openModal("newDm")}
          onIntegrations={() => openModal("integrations")}
        />
      </div>

      {menuOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          onClick={closeMenu}
          className="fixed inset-0 z-10 bg-black/60 md:hidden"
        />
      ) : null}

      <main className="relative flex min-w-0 flex-1 flex-col bg-panel">
        <Chat
          workspaceId={workspaceId}
          channelId={channelId}
          onOpenMenu={openMenu}
          onInvite={() => openModal("invite")}
          onSearch={() => openModal("search")}
        />
      </main>

      {modal === "invite" ? <InviteModal workspace={workspace} onClose={closeModal} /> : null}
      {modal === "browse" ? (
        <BrowseChannelsModal onClose={closeModal} onCreate={() => setModal("createChannel")} />
      ) : null}
      {modal === "createChannel" ? <CreateChannelModal onClose={closeModal} /> : null}
      {modal === "newDm" ? (
        <NewDmModal workspaceId={workspaceId} onInvite={() => setModal("invite")} onClose={closeModal} />
      ) : null}
      {modal === "integrations" ? <IntegrationsModal workspace={workspace} onClose={closeModal} /> : null}
      {modal === "search" ? <SearchModal workspaceId={workspaceId} onClose={closeModal} /> : null}
      {modal === "workspace" ? (
        <Modal title="Add a workspace" onClose={closeModal}>
          <WorkspaceForms onDone={closeModal} />
        </Modal>
      ) : null}
    </div>
  );
}

// Right side: the open channel, or what to show while there is none.
function Chat({ workspaceId, channelId, onOpenMenu, onInvite, onSearch }) {
  // Right after switching workspace, the store still holds the previous one.
  const loadedId = useWorkspaceStore((state) => state.workspaceId);
  const status = useWorkspaceStore((state) => state.status);
  const error = useWorkspaceStore((state) => state.error);
  const channels = useWorkspaceStore((state) => state.channels);
  const dms = useWorkspaceStore((state) => state.dms);
  const openWorkspace = useWorkspaceStore((state) => state.openWorkspace);

  if (loadedId !== workspaceId || status === "loading") return <ChatHeader onOpenMenu={onOpenMenu} />;

  if (status === "error") {
    return (
      <div className="m-auto flex flex-col items-center gap-4 px-5 text-center">
        <p className="text-ink-soft">{error}</p>
        <Button onClick={() => openWorkspace(workspaceId)}>Try again</Button>
      </div>
    );
  }

  const channel = [...channels, ...dms].find((item) => item._id === channelId);
  // No channel in the link, or one we can't see: open general. Every workspace has it.
  if (!channel) {
    const general = channels.find((item) => item.name === "general");
    return <Navigate to={`/w/${workspaceId}/${general._id}`} replace />;
  }

  return (
    <ChatPane key={channel._id} channel={channel} onOpenMenu={onOpenMenu} onInvite={onInvite} onSearch={onSearch} />
  );
}
