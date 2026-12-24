import React, { useEffect } from 'react';
import {
  Activity,
  Bot,
  FileText,
  Lightbulb,
  LucideIcon,
  Sliders,
  X,
} from 'lucide-react';
import {
  AclRule,
  CableType,
  CheckResult,
  FirewallPolicy,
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
  onUpsertFirewallPolicy?: (deviceId: string, policy: FirewallPolicy) => void;
  onRemoveFirewallPolicy?: (deviceId: string, policyId: number) => void;
  onToggleFirewallPolicy?: (deviceId: string, policyId: number) => void;
  onConnectPorts: (
    fromDevice: string,
    fromInterface: string,
    toDevice: string,
    toInterface: string,
    cableType?: CableType
  ) => void;
  onDisconnectLink: (linkId: string) => void;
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

const VISUAL_SUB_TABS: Array<{ id: VisualTabMode; label: string }> = [
  { id: 'ports', label: 'Ports' },
  { id: 'ip_vlans', label: 'IP & VLANs' },
  { id: 'firewall', label: 'Firewall' },
  { id: 'routing', label: 'Routing' },
  { id: 'cables', label: 'Cables' },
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
  onUpsertFirewallPolicy,
  onRemoveFirewallPolicy,
  onToggleFirewallPolicy,
  onConnectPorts,
  onDisconnectLink,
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
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const tabs: Array<{ id: InspectorTab; label: string; icon: LucideIcon }> = [
    { id: 'brief', label: sandboxMode ? 'Sandbox' : 'Brief', icon: FileText },
    { id: 'cli', label: 'Config', icon: Sliders },
    { id: 'packets', label: 'Packets', icon: Activity },
    { id: 'mentor', label: 'AI Tutor', icon: Bot },
    ...(!sandboxMode ? [{ id: 'hints' as const, label: 'Hints', icon: Lightbulb }] : []),
  ];

  return (
    <aside
      aria-label="Slide-over Inspector"
      className="fixed top-12 bottom-0 right-0 z-30 w-full max-w-[380px] border-l border-[var(--ng-border)] bg-[var(--ng-surface)] shadow-lg flex flex-col min-h-0"
    >
      {/* Clean Slide-Over Tab Bar */}
      <div className="px-2.5 py-2 border-b border-[var(--ng-border)] flex items-center justify-between gap-1 shrink-0">
        <div role="tablist" aria-label="Drawer Tabs" className="flex items-center gap-1 min-w-0 overflow-x-auto">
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
                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--ng-accent-soft)] text-[var(--ng-accent)]'
                    : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Close Panel"
          aria-label="Close Slide-Over Drawer"
          className="p-1 rounded text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)] shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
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
            <div className="px-3 py-2 border-b border-[var(--ng-border)] bg-[var(--ng-surface)] flex items-center gap-1 overflow-x-auto shrink-0">
              {VISUAL_SUB_TABS.map((vt) => (
                <button
                  key={vt.id}
                  type="button"
                  onClick={() => onChangeVisualTab(vt.id)}
                  className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
                    visualTab === vt.id
                      ? 'bg-[var(--ng-accent-soft)] text-[var(--ng-accent)]'
                      : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]'
                  }`}
                >
                  {vt.label}
                </button>
              ))}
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
                onUpsertFirewallPolicy={onUpsertFirewallPolicy}
                onRemoveFirewallPolicy={onRemoveFirewallPolicy}
                onToggleFirewallPolicy={onToggleFirewallPolicy}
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
