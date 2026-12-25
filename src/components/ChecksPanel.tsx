export function ChecksPanel({ issues }: { issues: string[] }) {
  return (
    <div className="checks" role="region" aria-label="Resume checks">
      {issues.length ? (
        <>
          <b>Resume checks · {issues.length}</b>
          <ul>{issues.map(i => <li key={i}>{i}</li>)}</ul>
        </>
      ) : (
        <><b>Resume checks</b> · ✓ No issues found</>
      )}
    </div>
  );
}
