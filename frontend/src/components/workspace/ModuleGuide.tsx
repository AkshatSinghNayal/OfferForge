/** On-demand workflow help, rather than another permanent dashboard panel. */
export function ModuleGuide({
  steps,
}: {
  steps: { title: string; detail: string }[];
}) {
  return (
    <details className="module-guide">
      <summary>How to use this workspace</summary>
      <ol>
        {steps.map((step, index) => (
          <li key={step.title}>
            <span>{index + 1}</span>
            <div>
              <strong>{step.title}</strong>
              <p>{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </details>
  );
}
