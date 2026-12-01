import { useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate, useParams } from "react-router-dom";
import CenteredPage from "../components/CenteredPage";
import { FormError, SubmitButton } from "../components/FormParts";
import { getErrorMessage } from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useWorkspaceStore } from "../store/workspaceStore";

// "/join/:inviteCode". Guests are sent to the login page first and come back here afterwards.
export default function JoinPage() {
  const { inviteCode } = useParams();
  const navigate = useNavigate();
  const name = useAuthStore((state) => state.user.name);
  const joinWorkspace = useWorkspaceStore((state) => state.joinWorkspace);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const workspace = await joinWorkspace(inviteCode);
      toast.success(`Welcome to ${workspace.name}`);
      navigate(`/w/${workspace._id}`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <CenteredPage
      title="You're invited to a workspace"
      subtitle={`You'll join as ${name}. Everyone there can see your name and email.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError message={error} />
        <SubmitButton busy={busy} busyText="Joining workspace…">
          Join workspace
        </SubmitButton>
      </form>
      <Link to="/" className="mt-6 inline-block font-semibold text-link underline underline-offset-4">
        Not now
      </Link>
    </CenteredPage>
  );
}
