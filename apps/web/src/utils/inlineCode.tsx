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
        className="px-1 py-0.5 rounded bg-white/[0.07] border border-white/[0.08] font-mono text-[0.9em] text-[#F4F4F5]"
      >
        {part.slice(1, -1)}
      </code>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}
