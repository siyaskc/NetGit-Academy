import React from 'react';
import { ExternalLink, Github } from 'lucide-react';

export const FooterBar: React.FC = () => {
  return (
    <footer className="shrink-0 border-t border-white/[0.08] bg-[#14141B]/90 px-4 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#A1A1AA]">
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
        <a
          href="https://net-git.pages.dev/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[#F4F4F5] hover:text-[#8B5CF6] transition-colors font-medium"
        >
          <span>NetGit Desktop</span>
          <ExternalLink className="w-3 h-3" />
        </a>
        <span className="text-white/20">•</span>
        <a
          href="https://github.com/siyaskc/NetGit"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-[#F4F4F5] transition-colors"
        >
          <Github className="w-3 h-3" />
          <span>siyaskc/NetGit</span>
        </a>
        <span className="text-white/20">•</span>
        <a
          href="https://github.com/siyaskc/NetGit-Academy"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-[#F4F4F5] transition-colors"
        >
          <Github className="w-3 h-3" />
          <span>siyaskc/NetGit-Academy</span>
        </a>
      </div>
      <p className="text-center sm:text-right text-[11px] text-[#A1A1AA]/85">
        Independent study platform. Cisco, CCENT, CCNA, and CCNP are trademarks of Cisco Systems, Inc.
      </p>
    </footer>
  );
};
