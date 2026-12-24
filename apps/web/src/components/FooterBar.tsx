import React from 'react';
import { Download, ExternalLink, Github } from 'lucide-react';
import { RELEASE_TAG, RELEASES_LATEST_URL } from '../version';

export const FooterBar: React.FC = () => {
  return (
    <footer className="shrink-0 border-t border-[var(--ng-border)] bg-[var(--ng-surface)] px-4 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[var(--ng-text-muted)]">
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
        <a
          href="https://net-git.pages.dev/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[var(--ng-text)] hover:text-[var(--ng-accent)] transition-colors font-medium"
        >
          <span>NetGit Desktop</span>
          <ExternalLink className="w-3 h-3" />
        </a>
        <span className="opacity-30">•</span>
        <a
          href="https://github.com/siyaskc/NetGit"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-[var(--ng-text)] transition-colors"
        >
          <Github className="w-3 h-3" />
          <span>siyaskc/NetGit</span>
        </a>
        <span className="opacity-30">•</span>
        <a
          href="https://github.com/siyaskc/NetGit-Academy"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-[var(--ng-text)] transition-colors"
        >
          <Github className="w-3 h-3" />
          <span>siyaskc/NetGit-Academy</span>
        </a>
        <span className="opacity-30">•</span>
        <a
          href={RELEASES_LATEST_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-[var(--ng-text)] transition-colors"
        >
          <Download className="w-3 h-3" />
          <span>Releases ({RELEASE_TAG})</span>
        </a>
      </div>
      <p className="text-center sm:text-right text-[11px] text-[var(--ng-text-muted)]">
        Independent study platform. Cisco, CCENT, CCNA, and CCNP are trademarks of Cisco Systems, Inc.
      </p>
    </footer>
  );
};
