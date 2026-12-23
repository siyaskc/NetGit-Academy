import React from 'react';

/**
 * Renders inline backtick spans (e.g. `int g0/0`) as styled monospace code badges.
 */
export function renderInlineCode(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, i) =>
    part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
      <code
        key={i}
        className="px-1 py-0.5 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[0.9em] text-[var(--ng-text)]"
      >
        {part.slice(1, -1)}
      </code>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}
