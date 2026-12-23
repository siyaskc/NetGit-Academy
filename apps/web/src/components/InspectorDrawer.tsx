import React, { useState } from 'react';
import {
  Activity,
  BookOpen,
  Cable,
  Cpu,
  ExternalLink,
  FileText,
  Lightbulb,
  PanelRightClose,
  Route as RouteIcon,
  Shield,
  Sliders,
  Terminal as TerminalIcon,
  Volume2,
} from 'lucide-react';
import {
  AclRule,
  CableType,
  CheckResult,
  GradeReport,
  LabDefinition,
  LabFault,
  LabLiveProgress,
  NetworkState,
  PduSimulationTrace,
  ProgressChecklistItem,
} from '@netgit/engine';
import { AuthSession } from '../auth/trialGate';
import { LabBriefPanel } from './LabBriefPanel';
import { SandboxPanel } from './SandboxPanel';
import { PacketsPanel } from './PacketsPanel';
import { HintsPanel } from './HintsPanel';
import { VoiceMentorPanel } from './VoiceMentorPanel';
import { VisualConfigPanel, VisualTabMode } from './VisualConfigPanel';
import { SandboxPresetId } from '../sandbox/sandboxPresets';

export type InspectorTab = 'brief' | 'cli' | 'packets' | 'mentor' | 'hints';

interface InspectorDrawerProps {
  open: boolean;
  activeTab: InspectorTab;
  onChangeTab: (tab: InspectorTab) => void;
  onClose: () => void;
  lab: LabDefinition;
  progress: LabLiveProgress;
  sandboxMode: boolean;
  activeFault: LabFault | null;
  lastGrade: GradeReport | null;
  taskResults: Record<string, CheckResult>;
  session: AuthSession;
  hasNextLab?: boolean;
  onNextLab?: () => void;
  onFocusChecklistItem: (item: ProgressChecklistItem) => void;
  activeSandboxPreset?: SandboxPresetId | 'custom';
  onSelectSandboxPreset?: (presetId: SandboxPresetId) => void;
  onClearSandbox?: () => void;
  onSaveSandboxLocal?: () => boolean;
  onExportSandboxJson?: () => void;
  onImportSandboxJson?: (jsonText: string) => { ok: boolean; message: string };
  onSyncSandboxProfile?: () => void;
  onRequireSignIn: (reason: string) => void;
  onCheckTask: (checkId: string) => void;
  onCheckAll: () => void;
  onOpenLearn: () => void;
  state: NetworkState;
  selectedDeviceId: string;
  selectedPortName?: string;
  visualTab: VisualTabMode;
  onChangeVisualTab: (mode: VisualTabMode) => void;
  onSelectDevice: (deviceId: string, portName?: string) => void;
  onTogglePortAdmin: (deviceId: string, ifaceName: string, adminUp: boolean) => void;
  onUpdatePortDescription: (deviceId: string, ifaceName: string, description: string) => void;
  onUpdateSwitchport: (
    deviceId: string,
    ifaceName: string,
    opts: {
      mode: 'access' | 'trunk';
      accessVlan?: number;
      trunkAllowedVlans?: number[];
      portfast?: boolean;
    }
  ) => void;
  onUpdateInterfaceIp: (deviceId: string, ifaceName: string, ip: string, mask: string) => void;
  onApplyPcSettings: (
    deviceId: string,
    settings: { ipAddress: string; subnetMask: string; defaultGateway?: string; dnsServer?: string }
  ) => void;
  onRequestDhcp: (deviceId: string) => void;
  onUpsertVlan: (deviceId: string, vlanId: number, name: string) => void;
  onSetHostname: (deviceId: string, hostname: string) => void;
  onToggleIpRouting: (deviceId: string, enabled: boolean) => void;
  onSaveConfig: (deviceId: string) => void;
  onAddStaticRoute: (deviceId: string, prefix: string, mask: string, nextHop: string) => void;
  onRemoveStaticRoute: (deviceId: string, prefix: string, mask: string) => void;
  onAddOspfNetwork: (
    deviceId: string,
    processId: number,
    network: string,
    wildcard: string,
    area: number,
    routerId?: string
  ) => void;
  onRemoveOspfNetwork: (deviceId: string, index: number) => void;
  onAddAclRule: (
    deviceId: string,
    aclId: string,
    aclType: 'standard' | 'extended',
    rule: AclRule
  ) => void;
  onRemoveAclRule: (deviceId: string, aclId: string, index: number) => void;
  onBindInterfaceAcl: (
    deviceId: string,
    ifaceName: string,
    direction: 'in' | 'out',
    aclId?: string
  ) => void;
  onConnectPorts: (
    fromDevice: string,
    fromInterface: string,
    toDevice: string,
    toInterface: string,
    cableType?: CableType
  ) => void;
  onDisconnectLink: (linkId: string) => void;
  onOpenBottomCli: () => void;
  onPopOutCli: () => void;
  onInsertCommand: (cmd: string) => void;
  simMode: 'realtime' | 'simulation';
  onSimModeChange: (mode: 'realtime' | 'simulation') => void;
  pduFrom: string;
  pduTo: string;
  pduProto: 'icmp' | 'tcp' | 'udp';
  onChangePduFrom: (devId: string) => void;
  onChangePduTo: (devId: string) => void;
  onChangePduProto: (proto: 'icmp' | 'tcp' | 'udp') => void;
  pduTrace: PduSimulationTrace | null;
  pduStepIdx: number;
  pduPlaying: boolean;
  liveLoop: boolean;
  onStartTrace: () => void;
  onTogglePlaying: () => void;
  onStepForward: () => void;
  onResetTrace: () => void;
  onToggleLiveLoop: () => void;
  onSelectHop: (idx: number) => void;
}

const VISUAL_SUB_TABS: Array<{ id: VisualTabMode; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'ports', label: 'Ports', icon: Cpu },
  { id: 'ip_vlans', label: 'IP & VLANs', icon: Sliders },
  { id: 'firewall', label: 'Firewall', icon: Shield },
  { id: 'routing', label: 'Routing', icon: RouteIcon },
  { id: 'cables', label: 'Cables', icon: Cable },
];

export const InspectorDrawer: React.FC<InspectorDrawerProps> = ({
  open,
  activeTab,
  onChangeTab,
  onClose,
  lab,
  progress,
  sandboxMode,
  activeFault,
  lastGrade,
  taskResults,
  session,
  hasNextLab,
  onNextLab,
  onFocusChecklistItem,
  activeSandboxPreset = 'empty',
  onSelectSandboxPreset,
  onClearSandbox,
  onSaveSandboxLocal,
  onExportSandboxJson,
  onImportSandboxJson,
  onSyncSandboxProfile,
  onRequireSignIn,
  onCheckTask,
  onCheckAll,
  onOpenLearn,
  state,
  selectedDeviceId,
  selectedPortName,
  visualTab,
  onChangeVisualTab,
  onSelectDevice,
  onTogglePortAdmin,
  onUpdatePortDescription,
  onUpdateSwitchport,
  onUpdateInterfaceIp,
  onApplyPcSettings,
  onRequestDhcp,
  onUpsertVlan,
  onSetHostname,
  onToggleIpRouting,
  onSaveConfig,
  onAddStaticRoute,
  onRemoveStaticRoute,
  onAddOspfNetwork,
  onRemoveOspfNetwork,
  onAddAclRule,
  onRemoveAclRule,
  onBindInterfaceAcl,
  onConnectPorts,
  onDisconnectLink,
  onOpenBottomCli,
  onPopOutCli,
  onInsertCommand,
  simMode,
  onSimModeChange,
  pduFrom,
  pduTo,
  pduProto,
  onChangePduFrom,
  onChangePduTo,
  onChangePduProto,
  pduTrace,
  pduStepIdx,
  pduPlaying,
  liveLoop,
  onStartTrace,
  onTogglePlaying,
  onStepForward,
  onResetTrace,
  onToggleLiveLoop,
  onSelectHop,
}) => {
  const [cliSubNoteDismissed, setCliSubNoteDismissed] = useState(false);

  if (!open) return null;

  const tabs: Array<{ id: InspectorTab; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'brief', label: sandboxMode ? 'Build' : 'Brief', icon: FileText },
    { id: 'cli', label: 'CLI', icon: TerminalIcon },
    { id: 'packets', label: 'Packets', icon: Activity },
    { id: 'mentor', label: 'Mentor', icon: Volume2 },
    { id: 'hints', label: 'Hints', icon: Lightbulb },
  ];

  return (
    <aside
      aria-label="Docked Inspector Drawer"
      className="fixed inset-y-0 right-0 z-30 w-full max-w-[395px] lg:static lg:w-[355px] xl:w-[410px] 2xl:w-[430px] shrink-0 border-l border-[var(--ng-border)] bg-[var(--ng-surface)] flex flex-col min-h-0 shadow-2xl lg:shadow-none"
    >
      {/* Slim Inspector Tab Header */}
      <div className="px-2 py-2 border-b border-[var(--ng-border)] flex items-center justify-between gap-1 shrink-0">
        <div
          role="tablist"
          aria-label="Inspector Tabs"
          className="flex items-center gap-0.5 flex-1 min-w-0 overflow-x-auto"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(tab.id)}
                className={`inline-flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--ng-accent)]/15 border-[var(--ng-accent)] text-[var(--ng-text)]'
                    : 'bg-transparent border-transparent text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]'
                }`}
              >
                <Icon
                  className={`w-3 h-3 shrink-0 ${
                    active
                      ? tab.id === 'packets'
                        ? 'text-[#10B981]'
                        : tab.id === 'hints'
                          ? 'text-[#F59E0B]'
                          : 'text-[var(--ng-accent)]'
                      : 'text-current'
                  }`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Collapse Inspector Drawer"
          aria-label="Collapse Inspector Drawer"
          className="p-1.5 rounded-md text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)] shrink-0"
        >
          <PanelRightClose className="w-4 h-4" />
        </button>
      </div>

      {/* Active Inspector Body */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[var(--ng-bg)]">
        {activeTab === 'brief' && sandboxMode ? (
          <SandboxPanel
            state={state}
            selectedDeviceId={selectedDeviceId}
            activePresetId={activeSandboxPreset}
            session={session}
            pduFrom={pduFrom}
            pduTo={pduTo}
            pduProto={pduProto}
            pduTrace={pduTrace}
            onChangeFrom={onChangePduFrom}
            onChangeTo={onChangePduTo}
            onChangeProto={onChangePduProto}
            onSelectPreset={(id) => onSelectSandboxPreset?.(id)}
            onClearCanvas={() => onClearSandbox?.()}
            onSaveLocal={() => (onSaveSandboxLocal ? onSaveSandboxLocal() : false)}
            onExportJson={() => onExportSandboxJson?.()}
            onImportJson={(txt) =>
              onImportSandboxJson
                ? onImportSandboxJson(txt)
                : { ok: false, message: 'Import handler unavailable.' }
            }
            onSyncSandboxProfile={() => onSyncSandboxProfile?.()}
            onRequireSignIn={onRequireSignIn}
            onSelectDevice={(devId) => onSelectDevice(devId)}
            onSetHostname={onSetHostname}
            onUpdateInterfaceIp={onUpdateInterfaceIp}
            onApplyPcSettings={onApplyPcSettings}
            onUpdateSwitchport={onUpdateSwitchport}
            onUpdateZoneDescription={onUpdatePortDescription}
            onToggleInterfaceAdmin={onTogglePortAdmin}
            onRunSimulation={() => {
              onSimModeChange('simulation');
              onStartTrace();
            }}
          />
        ) : (
          activeTab === 'brief' && (
            <LabBriefPanel
              lab={lab}
              progress={progress}
              sandboxMode={sandboxMode}
              activeFault={activeFault}
              lastGrade={lastGrade}
              taskResults={taskResults}
              hasNextLab={hasNextLab}
              onNextLab={onNextLab}
              onFocusChecklistItem={onFocusChecklistItem}
              onCheckTask={onCheckTask}
              onCheckAll={onCheckAll}
              onOpenLearn={onOpenLearn}
            />
          )
        )}

        {activeTab === 'cli' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="p-2.5 border-b border-[var(--ng-border)] bg-[var(--ng-surface)] space-y-2 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onOpenBottomCli}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white flex-1 justify-center transition-colors"
                >
                  <TerminalIcon className="w-3.5 h-3.5" />
                  <span>Open Bottom CLI Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={onPopOutCli}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-[var(--ng-border)] bg-[var(--ng-soft-bg)] hover:border-[var(--ng-accent)] text-[var(--ng-text)]"
                  title="Pop out full CLI window"
                >
                  <ExternalLink className="w-3 h-3 text-[var(--ng-accent)]" />
                  <span>Pop out</span>
                </button>
              </div>

              {!cliSubNoteDismissed && (
                <div className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[var(--ng-soft-bg)] text-[10px] text-[var(--ng-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="w-3 h-3 text-[var(--ng-accent)]" />
                    <span>Hardware changes sync live to CLI.</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setCliSubNoteDismissed(true)}
                    className="hover:text-[var(--ng-text)]"
                  >
                    Hide
                  </button>
                </div>
              )}

              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {VISUAL_SUB_TABS.map((vt) => {
                  const Icon = vt.icon;
                  const active = visualTab === vt.id;
                  return (
                    <button
                      key={vt.id}
                      type="button"
                      onClick={() => onChangeVisualTab(vt.id)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border shrink-0 transition-colors ${
                        active
                          ? 'bg-[var(--ng-accent)]/15 border-[var(--ng-accent)] text-[var(--ng-text)]'
                          : 'bg-[var(--ng-soft-bg)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{vt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              <VisualConfigPanel
                mode={visualTab}
                state={state}
                selectedDeviceId={selectedDeviceId}
                selectedPortName={selectedPortName}
                onSelectDevice={onSelectDevice}
                onTogglePortAdmin={onTogglePortAdmin}
                onUpdatePortDescription={onUpdatePortDescription}
                onUpdateSwitchport={onUpdateSwitchport}
                onUpdateInterfaceIp={onUpdateInterfaceIp}
                onApplyPcSettings={onApplyPcSettings}
                onRequestDhcp={onRequestDhcp}
                onUpsertVlan={onUpsertVlan}
                onSetHostname={onSetHostname}
                onToggleIpRouting={onToggleIpRouting}
                onSaveConfig={onSaveConfig}
                onAddStaticRoute={onAddStaticRoute}
                onRemoveStaticRoute={onRemoveStaticRoute}
                onAddOspfNetwork={onAddOspfNetwork}
                onRemoveOspfNetwork={onRemoveOspfNetwork}
                onAddAclRule={onAddAclRule}
                onRemoveAclRule={onRemoveAclRule}
                onBindInterfaceAcl={onBindInterfaceAcl}
                onConnectPorts={onConnectPorts}
                onDisconnectLink={onDisconnectLink}
              />
            </div>
          </div>
        )}

        {activeTab === 'packets' && (
          <PacketsPanel
            state={state}
            simMode={simMode}
            onSimModeChange={onSimModeChange}
            pduFrom={pduFrom}
            pduTo={pduTo}
            pduProto={pduProto}
            onChangeFrom={onChangePduFrom}
            onChangeTo={onChangePduTo}
            onChangeProto={onChangePduProto}
            pduTrace={pduTrace}
            pduStepIdx={pduStepIdx}
            pduPlaying={pduPlaying}
            liveLoop={liveLoop}
            onStartTrace={onStartTrace}
            onTogglePlaying={onTogglePlaying}
            onStepForward={onStepForward}
            onResetTrace={onResetTrace}
            onToggleLiveLoop={onToggleLiveLoop}
            onSelectHop={onSelectHop}
          />
        )}

        {activeTab === 'mentor' && (
          <VoiceMentorPanel
            lab={lab}
            activeFault={activeFault}
            session={session}
            onRequireSignIn={onRequireSignIn}
            onRunVerificationCommand={onInsertCommand}
          />
        )}

        {activeTab === 'hints' && (
          <HintsPanel
            lab={lab}
            sandboxMode={sandboxMode}
            onInsertCommand={onInsertCommand}
          />
        )}
      </div>
    </aside>
  );
};
