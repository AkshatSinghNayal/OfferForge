import type { ReactNode } from "react";

/** One title, one explanation, and a single primary action per workspace page. */
export function PageHeader({
  title,
  description,
  action,
  context,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  context?: string;
}) {
  return (
    <header className="product-page-header">
      <div>
        {context && <p className="product-page-context">{context}</p>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="product-page-action">{action}</div>}
    </header>
  );
}
