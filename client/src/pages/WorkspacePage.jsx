import { useState } from "react";
import WorkspaceRail from "../components/WorkspaceRail";
import Sidebar from "../components/Sidebar";
import ChatHeader from "../components/ChatHeader";
import MessageList from "../components/MessageList";
import Composer from "../components/Composer";
import { channels, directMessages, messages, workspaces } from "../lib/placeholder";

// The main screen: workspace rail | channel sidebar | chat.
export default function WorkspacePage() {
  const [workspaceId, setWorkspaceId] = useState(workspaces[0]._id);
  const [chatId, setChatId] = useState(channels[0]._id);
  const [menuOpen, setMenuOpen] = useState(false); // only matters on small screens

  const workspace = workspaces.find((item) => item._id === workspaceId);
  const channel = channels.find((item) => item._id === chatId);
  const dm = directMessages.find((item) => item._id === chatId);
  const title = channel ? `#${channel.name}` : dm.name;

  function openChat(id) {
    setChatId(id);
    setMenuOpen(false);
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* Phones: slides over the chat. Larger screens: always visible. */}
      <div
        className={`fixed inset-y-0 left-0 z-20 flex transition-transform duration-200 md:visible md:static md:translate-x-0 ${
          menuOpen ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <WorkspaceRail workspaces={workspaces} activeId={workspaceId} onSelect={setWorkspaceId} />
        <Sidebar
          workspace={workspace}
          channels={channels}
          directMessages={directMessages}
          activeId={chatId}
          onSelect={openChat}
        />
      </div>

      {menuOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-10 bg-black/60 md:hidden"
        />
      ) : null}

      <main className="flex min-w-0 flex-1 flex-col bg-panel">
        <ChatHeader title={title} onOpenMenu={() => setMenuOpen(true)} />
        <p className="bg-raised px-5 py-2 text-sm text-ink-soft">
          This is a sample conversation. Real channels and messages arrive in Phase 2.
        </p>
        <MessageList messages={messages[chatId]} title={title} />
        <Composer title={title} />
      </main>
    </div>
  );
}
