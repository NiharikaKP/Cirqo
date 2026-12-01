import { Navigate } from "react-router-dom";
import CenteredPage from "../components/CenteredPage";
import WorkspaceForms from "../components/WorkspaceForms";
import { useAuthStore } from "../store/authStore";
import { useWorkspaceStore } from "../store/workspaceStore";

// "/": goes to the first workspace, or helps a new user to get one.
export default function HomePage() {
  const firstId = useWorkspaceStore((state) => state.workspaces[0]?._id);
  const name = useAuthStore((state) => state.user.name);

  if (firstId) return <Navigate to={`/w/${firstId}`} replace />;

  return (
    <CenteredPage
      title={`Hello, ${name.split(" ")[0]}`}
      subtitle="A workspace is where your team talks. Create one, or open an invite."
    >
      <WorkspaceForms />
    </CenteredPage>
  );
}
