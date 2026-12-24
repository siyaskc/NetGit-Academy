import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  Boxes,
  Calendar,
  Download,
  Lock,
  Terminal,
} from 'lucide-react';
import { LabDefinition, XpProgressSummary } from '@netgit/engine';
import { inferCatalogIdFromDevice } from '../devices/deviceCatalog';
import { DeviceArtwork } from './DeviceArtwork';
import { APP_VERSION } from '../version';

interface HomeViewProps {
  labs: LabDefinition[];
  nextLab: LabDefinition;
  completedCount: number;
  activeWeek: number;
  signedIn: boolean;
  xpSummary: XpProgressSummary;
  onStartGuidedLabs: () => void;
  onLaunchSandbox: () => void;
  onViewStudyPlan: () => void;
  onOpenLearnModule: (moduleNum: number) => void;
  onOpenDesktopDownload: () => void;
  onOpenCurriculum: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  labs,
  nextLab,
  completedCount,
  activeWeek,
  signedIn,
  xpSummary,
  onStartGuidedLabs,
  onLaunchSandbox,
  onViewStudyPlan,
  onOpenLearnModule,
  onOpenDesktopDownload,
  onOpenCurriculum,
}) => {
  const totalLabs = labs.length;
  const pct = totalLabs > 0 ? Math.round((completedCount / totalLabs) * 100) : 0;

  const nextLabHardware = useMemo(() => {
    const ids = nextLab.topology.devices
      .slice(0, 3)
      .map((d) => inferCatalogIdFromDevice({ id: d.id, name: d.name, type: d.type, catalogId: d.catalogId }));
    const unique = Array.from(new Set(ids));
    return unique.length > 0 ? unique : ['switch', 'router'];
  }, [nextLab]);

  return (
    <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Minimal Engineering Heading */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--ng-text)]">
              NetGit Academy
            </h1>
            <p className="text-sm text-[var(--ng-muted)]">
              Interactive networking, switching, routing, and security labs. Pick where you want to start.
            </p>
          </div>
          <div className="text-xs font-mono text-[var(--ng-muted)] shrink-0">
            Lv.{xpSummary.level} <span className="text-[var(--ng-text)] font-semibold">{xpSummary.rank}</span> &middot; {xpSummary.totalXp} XP
          </div>
        </header>

        {/* Three Primary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Start Guided Labs */}
          <section className="rounded-lg border border-[var(--ng-border)] bg-[var(--ng-surface)] p-5 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[var(--ng-muted)]">
                <Terminal className="w-[18px] h-[18px]" strokeWidth={1.75} />
                <span className="inline-flex items-center gap-1 text-xs font-mono">
                  {!signedIn && <Lock className="w-3 h-3" />}
                  <span>{completedCount}/{totalLabs} done</span>
                </span>
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[var(--ng-text)]">
                  Start Guided Labs
                </h2>
                <p className="text-xs text-[var(--ng-muted)] leading-relaxed">
                  Lab {nextLab.order} of {totalLabs} &middot; {nextLab.title}
                </p>
              </div>
              <div className="rounded-md bg-[var(--ng-elevated)]/70 border border-[var(--ng-border)] px-3 py-2 flex items-center justify-center gap-3">
                {nextLabHardware.map((cid) => (
                  <DeviceArtwork
                    key={cid}
                    catalogId={cid}
                    alt={cid}
                    className="w-14 h-10"
                    groundedShadow
                  />
                ))}
              </div>
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-[var(--ng-elevated)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--ng-accent)] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onStartGuidedLabs}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white transition-colors"
            >
              <span>Continue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </section>

          {/* Card 2: Open Sandbox */}
          <section className="rounded-lg border border-[var(--ng-border)] bg-[var(--ng-surface)] p-5 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[var(--ng-muted)]">
                <Boxes className="w-[18px] h-[18px]" strokeWidth={1.75} />
                <span className="text-xs font-mono">Free Play</span>
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[var(--ng-text)]">Open Sandbox</h2>
                <p className="text-xs text-[var(--ng-muted)] leading-relaxed">
                  Build your own network topology from scratch.
                </p>
              </div>
              <div className="rounded-md bg-[var(--ng-elevated)]/70 border border-[var(--ng-border)] px-3 py-2 flex items-center justify-center gap-3">
                {['firewall', 'switch', 'server'].map((cid) => (
                  <DeviceArtwork
                    key={cid}
                    catalogId={cid}
                    alt={cid}
                    className="w-14 h-10"
                    groundedShadow
                  />
                ))}
              </div>
              <p className="text-[11px] text-[var(--ng-muted)]">
                Switches, routers, FortiGate firewalls, Linux/SOC hosts, and hop-by-hop trace.
              </p>
            </div>

            <button
              type="button"
              onClick={onLaunchSandbox}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium border border-[var(--ng-border)] bg-[var(--ng-soft-bg)] hover:bg-[var(--ng-soft-hover)] text-[var(--ng-text)] transition-colors"
            >
              <span>Launch Sandbox</span>
              <ArrowRight className="w-3.5 h-3.5 text-[var(--ng-muted)]" />
            </button>
          </section>

          {/* Card 3: 90-Day Study Plan */}
          <section className="rounded-lg border border-[var(--ng-border)] bg-[var(--ng-surface)] p-5 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[var(--ng-muted)]">
                <Calendar className="w-[18px] h-[18px]" strokeWidth={1.75} />
                <span className="inline-flex items-center gap-1 text-xs font-mono">
                  {!signedIn && <Lock className="w-3 h-3" />}
                  <span>Week {activeWeek}/12</span>
                </span>
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[var(--ng-text)]">
                  90-Day Study Plan
                </h2>
                <p className="text-xs text-[var(--ng-muted)] leading-relaxed">
                  Structured weekly sprints across Foundations, CCNA switching/routing, and Security.
                </p>
              </div>
              <div className="rounded-md bg-[var(--ng-elevated)]/70 border border-[var(--ng-border)] px-3 py-2 flex items-center justify-center gap-3">
                {['pc', 'router', 'ap'].map((cid) => (
                  <DeviceArtwork
                    key={cid}
                    catalogId={cid}
                    alt={cid}
                    className="w-14 h-10"
                    groundedShadow
                  />
                ))}
              </div>
              <p className="text-[11px] text-[var(--ng-muted)]">
                4 phases &middot; 18 modules &middot; 12 weekly milestones
              </p>
            </div>

            <button
              type="button"
              onClick={onViewStudyPlan}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium border border-[var(--ng-border)] bg-[var(--ng-soft-bg)] hover:bg-[var(--ng-soft-hover)] text-[var(--ng-text)] transition-colors"
            >
              <span>View Plan</span>
              <ArrowRight className="w-3.5 h-3.5 text-[var(--ng-muted)]" />
            </button>
          </section>
        </div>

        {/* Quiet Utility Footer Row */}
        <div className="pt-4 border-t border-[var(--ng-border)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ng-muted)]">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onOpenCurriculum}
              className="inline-flex items-center gap-1.5 hover:text-[var(--ng-text)] transition-colors"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Browse 18 Modules</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenLearnModule(nextLab.module)}
              className="inline-flex items-center gap-1.5 hover:text-[var(--ng-text)] transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Read Module {nextLab.module} Theory</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenDesktopDownload}
            className="inline-flex items-center gap-1.5 hover:text-[var(--ng-text)] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Desktop App (v{APP_VERSION} · Win &amp; Linux)</span>
          </button>
        </div>
      </div>
    </main>
  );
};
