export default function OnlineDot({ online }) {
  return (
    <>
      <span className={`size-2.5 shrink-0 rounded-full ${online ? "bg-online" : "border-2 border-ink-soft/60"}`} />
      <span className="sr-only">{online ? "Online" : "Offline"}</span>
    </>
  );
}
