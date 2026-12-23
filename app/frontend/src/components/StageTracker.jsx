// Shows where a case stands in the product flow and the one next step.
const STAGES = [
  { key: "investigate", label: "Investigate", owner: "Analyst", next: "Finish your review and send the case to a supervisor." },
  { key: "review", label: "Review", owner: "Supervisor", next: "Approve the case, then share flagged accounts with partner banks." },
  { key: "share", label: "Share with banks", owner: "Supervisor", next: "Waiting for partner banks to confirm the flagged accounts." },
  { key: "appeal", label: "Appeal", owner: "Supervisor", next: "Decide any open appeal. Otherwise, close the case." },
  { key: "close", label: "Close", owner: "Supervisor", next: "Case is closed and the SAR is filed." },
];

// Maps the backend case status onto a stage index.
export function stageIndexFor(status) {
  if (status === "Closed") return 4;
  if (status === "Reviewed") return 2;
  if (status === "Pending review") return 1;
  return 0;
}

export default function StageTracker({ status }) {
  const index = stageIndexFor(status);
  const stage = STAGES[index];
  return (
    <section className="card stage-tracker">
      <ol className="stage-steps">
        {STAGES.map((s, i) => (
          <li key={s.key} className={i < index ? "done" : i === index ? "current" : ""}>
            <span className="stage-dot">{i < index ? "✓" : i + 1}</span>
            <span className="stage-label">{s.label}</span>
            <span className="stage-owner">{s.owner}</span>
          </li>
        ))}
      </ol>
      <div className="stage-next"><strong>Next step:</strong> {stage.next}</div>
    </section>
  );
}
