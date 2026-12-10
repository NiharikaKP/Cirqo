import { useEffect, useRef, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import BrowseChannelsModal from "../components/BrowseChannelsModal";
import Button from "../components/Button";
import ChatHeader from "../components/ChatHeader";
import ChatPane from "../components/ChatPane";
import ConnectionBanner from "../components/ConnectionBanner";
import CreateChannelModal from "../components/CreateChannelModal";
import IntegrationsModal from "../components/IntegrationsModal";
import InviteModal from "../components/InviteModal";
import { MessageSkeleton } from "../components/MessageList";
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
  const drawerRef = useRef(null);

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

  // Phones: while the menu is open, Esc closes it and the keyboard focus moves into it.
  // Closing it gives the focus back to the menu button.
  useEffect(() => {
    if (!menuOpen) return;
    // The current channel if there is one, else the first thing in the menu.
    const drawer = drawerRef.current;
    (drawer.querySelector('[data-sidebar] [aria-current="page"]') ?? drawer.querySelector("a, button"))?.focus();

    const closeOnEsc = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    // Turning a phone sideways can make the screen wide enough for the normal layout: no menu then.
    const wide = matchMedia("(min-width: 48rem)");
    const closeWhenWide = (event) => {
      if (event.matches) setMenuOpen(false);
    };
    document.addEventListener("keydown", closeOnEsc);
    wide.addEventListener("change", closeWhenWide);
    return () => {
      document.removeEventListener("keydown", closeOnEsc);
      wide.removeEventListener("change", closeWhenWide);
      // Only if the focus is still in the menu: after picking a channel it stays on that channel.
      // The button is looked up (not remembered) because Safari never focuses a tapped button.
      if (drawer.contains(document.activeElement)) document.querySelector('[aria-controls="app-menu"]')?.focus();
    };
  }, [menuOpen]);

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

  // For keyboard users: the first Tab on the page offers to jump over the two side columns.
  function skipToChat(event) {
    event.preventDefault(); // we move the focus ourselves, so the URL doesn't change
    document.getElementById("chat").focus();
  }

  return (
    <div className="flex h-full overflow-hidden">
      <a
        href="#chat"
        onClick={skipToChat}
        className="sr-only z-30 rounded-full bg-accent px-4 py-2 font-semibold text-on-accent focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to chat
      </a>

      {/* Phones: slides over the chat. Larger screens: always visible. */}
      <div
        ref={drawerRef}
        id="app-menu"
        data-open={menuOpen ? "" : undefined}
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

      {/* inert = while the phone menu covers the chat, Tab and screen readers skip it.
          React 18 only passes inert on as a string: "" means on, undefined means off. */}
      <main
        id="chat"
        tabIndex={-1}
        inert={menuOpen ? "" : undefined}
        className="relative flex min-w-0 flex-1 flex-col bg-panel outline-none"
      >
        <ConnectionBanner />
        <Chat
          workspaceId={workspaceId}
          channelId={channelId}
          menuOpen={menuOpen}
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
function Chat({ workspaceId, channelId, menuOpen, onOpenMenu, onInvite, onSearch }) {
  // Right after switching workspace, the store still holds the previous one.
  const loadedId = useWorkspaceStore((state) => state.workspaceId);
  const status = useWorkspaceStore((state) => state.status);
  const error = useWorkspaceStore((state) => state.error);
  const channels = useWorkspaceStore((state) => state.channels);
  const dms = useWorkspaceStore((state) => state.dms);
  const openWorkspace = useWorkspaceStore((state) => state.openWorkspace);

  if (loadedId !== workspaceId || status === "loading") {
    return (
      <>
        <ChatHeader menuOpen={menuOpen} onOpenMenu={onOpenMenu} />
        <MessageSkeleton />
      </>
    );
  }

  // The header stays, so on a phone the menu (and the other workspaces) can still be opened.
  if (status === "error") {
    return (
      <>
        <ChatHeader menuOpen={menuOpen} onOpenMenu={onOpenMenu} />
        <div className="m-auto flex flex-col items-center gap-4 px-5 text-center">
          <p className="text-ink-soft">{error}</p>
          <Button onClick={() => openWorkspace(workspaceId)}>Try again</Button>
        </div>
      </>
    );
  }

  const channel = [...channels, ...dms].find((item) => item._id === channelId);
  // No channel in the link, or one we can't see: open general. Every workspace has it.
  if (!channel) {
    const general = channels.find((item) => item.name === "general");
    return <Navigate to={`/w/${workspaceId}/${general._id}`} replace />;
  }

  return (
    <ChatPane
      key={channel._id}
      channel={channel}
      menuOpen={menuOpen}
      onOpenMenu={onOpenMenu}
      onInvite={onInvite}
      onSearch={onSearch}
    />
  );
}
