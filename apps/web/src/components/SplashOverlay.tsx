import React, { useEffect, useState } from 'react';
import { NetGitLogo } from './NetGitLogo';

export const SPLASH_SEEN_KEY = 'netgit_splash_seen';

interface SplashOverlayProps {
  onDone?: () => void;
}

export const SplashOverlay: React.FC<SplashOverlayProps> = ({ onDone }) => {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SPLASH_SEEN_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [fadingOut, setFadingOut] = useState(false);

  const dismiss = () => {
    try {
      sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setFadingOut(true);
    setTimeout(() => {
      setVisible(false);
      onDone?.();
    }, 180);
  };

  useEffect(() => {
    if (!visible) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced ? 900 : 1350;
    const timer = setTimeout(dismiss, duration);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Welcome to NetGit Academy"
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[var(--ng-bg)] text-[var(--ng-text)] transition-opacity duration-200 ng-splash-enter ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <button
        type="button"
        onClick={dismiss}
        className="absolute top-4 right-4 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--ng-border)] bg-[var(--ng-surface)] text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:border-[var(--ng-accent)] transition-colors"
      >
        Skip
      </button>

      <div className="flex flex-col items-center gap-4">
        <div
          className="relative p-5 rounded-2xl bg-[var(--ng-surface)] border border-[var(--ng-border)]"
          style={{ boxShadow: '0 0 36px var(--ng-cable-halo)' }}
        >
          <div className="ng-splash-logo">
            <NetGitLogo className="w-12 h-12" />
          </div>
        </div>

        <div className="text-center space-y-1">
          <div className="text-lg font-semibold tracking-tight text-[var(--ng-text)]">
            NetGit Academy
          </div>
          <div className="text-xs font-mono text-[var(--ng-accent)]">
            Welcome to NetGit Academy · Initializing Hardware Lab Engine
          </div>
        </div>
      </div>
    </div>
  );
};
