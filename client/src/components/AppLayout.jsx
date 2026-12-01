import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { useRealtime } from "../hooks/useRealtime";
import { useWorkspaceStore } from "../store/workspaceStore";
import StartupScreen from "./StartupScreen";

// Around every page for logged-in users: opens the socket and loads my workspaces once.
export default function AppLayout() {
  const loaded = useWorkspaceStore((state) => state.workspaces !== null);
  const failed = useWorkspaceStore((state) => state.workspacesError !== "");
  const loadWorkspaces = useWorkspaceStore((state) => state.loadWorkspaces);

  useRealtime();
  useEffect(() => {
    loadWorkspaces();
  }, [loadWorkspaces]);

  if (!loaded) return <StartupScreen offline={failed} onRetry={loadWorkspaces} />;
  return <Outlet />;
}
