import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Boxes,
  CheckCircle2,
  Cloud,
  Download,
  Play,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  NetworkState,
  PduSimulationTrace,
  isConsolePort,
  isValidIp,
  isValidMask,
} from '@netgit/engine';
import { AuthSession } from '../auth/trialGate';
import { SANDBOX_PRESETS, SandboxPresetId } from '../sandbox/sandboxPresets';
import { inferCatalogIdFromDevice, getCatalogDevice } from '../devices/deviceCatalog';
import { DeviceArtwork } from './DeviceArtwork';

interface SandboxPanelProps {
  state: NetworkState;
  selectedDeviceId: string;
  activePresetId: SandboxPresetId | 'custom';
  session: AuthSession;
  pduFrom: string;
  pduTo: string;
  pduProto: 'icmp' | 'tcp' | 'udp';
  pduTrace: PduSimulationTrace | null;
  onChangeFrom: (devId: string) => void;
  onChangeTo: (devId: string) => void;
  onChangeProto: (proto: 'icmp' | 'tcp' | 'udp') => void;
  onSelectPreset: (presetId: SandboxPresetId) => void;
  onClearCanvas: () => void;
  onSaveLocal: () => boolean;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => { ok: boolean; message: string };
  onSyncSandboxProfile: () => void;
  onRequireSignIn: (reason: string) => void;
  onSelectDevice: (deviceId: string) => void;
  onSetHostname: (deviceId: string, hostname: string) => void;
  onUpdateInterfaceIp: (deviceId: string, ifaceName: string, ip: string, mask: string) => void;
  onApplyPcSettings: (
    deviceId: string,
    settings: { ipAddress: string; subnetMask: string; defaultGateway?: string; dnsServer?: string }
  ) => void;
  onUpdateSwitchport: (
    deviceId: string,
    ifaceName: string,
    opts: { mode: 'access' | 'trunk'; accessVlan?: number; trunkAllowedVlans?: number[] }
  ) => void;
  onUpdateZoneDescription: (deviceId: string, ifaceName: string, desc: string) => void;
  onToggleInterfaceAdmin: (deviceId: string, ifaceName: string, adminUp: boolean) => void;
  onRunSimulation: () => void;
}

export const SandboxPanel: React.FC<SandboxPanelProps> = ({
  state,
  selectedDeviceId,
  activePresetId,
  session,
  pduFrom,
  pduTo,
  pduProto,
  pduTrace,
  onChangeFrom,
  onChangeTo,
  onChangeProto,
  onSelectPreset,
  onClearCanvas,
  onSaveLocal,
  onExportJson,
  onImportJson,
  onSyncSandboxProfile,
  onRequireSignIn,
  onSelectDevice,
  onSetHostname,
  onUpdateInterfaceIp,
  onApplyPcSettings,
  onUpdateSwitchport,
  onUpdateZoneDescription,
  onToggleInterfaceAdmin,
  onRunSimulation,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const devices = Object.values(state.devices);
  const device = state.devices[selectedDeviceId] ?? devices[0];

  const dataIfaces = device
    ? Object.values(device.interfaces).filter((i) => !isConsolePort(i.name))
    : [];

  const [quickHostname, setQuickHostname] = useState('');
  const [quickIface, setQuickIface] = useState('');
  const [quickIp, setQuickIp] = useState('');
  const [quickMask, setQuickMask] = useState('255.255.255.0');
  const [quickGw, setQuickGw] = useState('');
  const [quickVlan, setQuickVlan] = useState('1');
  const [quickZone, setQuickZone] = useState('');
  const [fieldErr, setFieldErr] = useState<string | null>(null);

  useEffect(() => {
    if (!device) return;
    setQuickHostname(device.name);
    const firstIface =
      dataIfaces.find((i) => i.ipAddress) ?? dataIfaces[0];
    const ifName = firstIface?.name ?? '';
    setQuickIface(ifName);
    setQuickIp(firstIface?.ipAddress ?? '');
    setQuickMask(firstIface?.subnetMask ?? '255.255.255.0');
    setQuickGw(device.defaultGateway ?? '');
    setQuickVlan(String(firstIface?.accessVlan ?? 1));
    setQuickZone(firstIface?.description ?? '');
    setFieldErr(null);
  }, [device?.id]);

  useEffect(() => {
    if (!device || !quickIface) return;
    const iface = device.interfaces[quickIface];
    if (!iface) return;
    setQuickIp(iface.ipAddress ?? '');
    setQuickMask(iface.subnetMask ?? '255.255.255.0');
    setQuickVlan(String(iface.accessVlan ?? 1));
    setQuickZone(iface.description ?? '');
    setFieldErr(null);
  }, [quickIface, device?.id]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJson(typeof reader.result === 'string' ? reader.result : '');
      setNotice({ ok: res.ok, text: res.message });
    };
    reader.readAsText(f);
    e.target.value = '';
  };

  const applyQuickConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!device) return;
    if (quickHostname.trim() && quickHostname.trim() !== device.name) {
      onSetHostname(device.id, quickHostname.trim());
    }
    const isEndHost =
      device.type === 'pc' || device.type === 'laptop' || device.type === 'server';
    const isSwitch = device.type === 'l2switch' || device.type === 'l3switch';

    if (quickIp.trim()) {
      if (!isValidIp(quickIp.trim()) || !isValidMask(quickMask.trim())) {
        setFieldErr('Enter a valid IPv4 address and subnet mask.');
        return;
      }
      if (quickGw.trim() && !isValidIp(quickGw.trim())) {
        setFieldErr('Default gateway must be a valid IPv4 address.');
        return;
      }
      if (isEndHost) {
        onApplyPcSettings(device.id, {
          ipAddress: quickIp.trim(),
          subnetMask: quickMask.trim(),
          defaultGateway: quickGw.trim() || undefined,
        });
      } else if (quickIface) {
        onUpdateInterfaceIp(device.id, quickIface, quickIp.trim(), quickMask.trim());
      }
    }

    if (quickIface && isSwitch && !quickIface.startsWith('Vlan')) {
      const vid = Number(quickVlan);
      if (Number.isInteger(vid) && vid >= 1 && vid <= 4094) {
        onUpdateSwitchport(device.id, quickIface, { mode: 'access', accessVlan: vid });
      }
    }

    if (quickIface && !isEndHost) {
      onUpdateZoneDescription(device.id, quickIface, quickZone.trim());
    }

    setFieldErr(null);
    setNotice({ ok: true, text: `Updated ${quickHostname.trim() || device.name} configuration.` });
  };

  return (
    <div className="p-4 sm:p-5 space-y-4 overflow-y-auto h-full">
      {/* 1. Custom Topology Starters & Persistence */}
      <section className="rounded-xl p-3.5 bg-[var(--ng-surface)] border border-[var(--ng-border)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
            <Boxes className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
            <span>Custom Sandbox Builder</span>
          </div>
          <span className="text-[10px] font-mono text-[var(--ng-muted)]">
            {devices.length} Nodes · {state.links.length} Links
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {SANDBOX_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                title={preset.description}
                onClick={() => {
                  onSelectPreset(preset.id);
                  setNotice({ ok: true, text: `Loaded preset: ${preset.label}` });
                }}
                className={`px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                  active
                    ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)] text-[var(--ng-text)]'
                    : 'bg-[var(--ng-elevated)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                <div className="text-[11px] font-semibold truncate">{preset.label}</div>
              </button>
            );
          })}
        </div>

        {/* Save / Export / Import JSON + Cloud Profile Sync */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[var(--ng-border)]">
          <button
            type="button"
            onClick={() => {
              const ok = onSaveLocal();
              setNotice({
                ok,
                text: ok ? 'Saved sandbox topology locally.' : 'Could not access localStorage.',
              });
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-[var(--ng-elevated)] border border-[var(--ng-border)] hover:border-[var(--ng-accent)] text-[var(--ng-text)]"
          >
            <Save className="w-3 h-3 text-[#10B981]" />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-[var(--ng-elevated)] border border-[var(--ng-border)] hover:border-[var(--ng-accent)] text-[var(--ng-text)]"
          >
            <Download className="w-3 h-3 text-[var(--ng-accent)]" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-[var(--ng-elevated)] border border-[var(--ng-border)] hover:border-[#10B981] text-[var(--ng-text)]"
          >
            <Upload className="w-3 h-3 text-[#10B981]" />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              if (!session.signedIn) {
                onRequireSignIn('Sign in with your email to sync custom sandbox presets to your profile');
                return;
              }
              onSyncSandboxProfile();
              setNotice({ ok: true, text: `Synced custom topology for ${session.email}.` });
            }}
            title={session.signedIn ? 'Sync sandbox preset to profile' : 'Sign In to sync presets'}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-[var(--ng-elevated)] border border-[var(--ng-border)] hover:border-[var(--ng-accent)] text-[var(--ng-accent)]"
          >
            <Cloud className="w-3 h-3" />
            <span>{session.signedIn ? 'Sync' : 'Sync'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClearCanvas();
              setNotice({ ok: true, text: 'Cleared sandbox canvas.' });
            }}
            className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border border-[#EF4444]/35 text-[#EF4444] hover:bg-[#EF4444]/10"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear Canvas</span>
          </button>
        </div>

        {notice && (
          <div
            className={`px-2.5 py-1.5 rounded text-[11px] border ${
              notice.ok
                ? 'bg-[#10B981]/10 border-[#10B981]/35 text-[#10B981]'
                : 'bg-[#EF4444]/10 border-[#EF4444]/35 text-[#EF4444]'
            }`}
          >
            {notice.text}
          </div>
        )}
      </section>

      {/* 2. Interactive Ping / Trace Path Simulation */}
      <section className="rounded-xl p-3.5 bg-[var(--ng-surface)] border border-[var(--ng-border)] space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
          <Activity className="w-3.5 h-3.5 text-[#10B981]" />
          <span>Run Simulation / Ping Path</span>
        </div>

        {devices.length < 2 ? (
          <div className="text-[11px] text-[var(--ng-muted)]">
            Place at least two devices from <strong className="text-[var(--ng-text)]">Device Palette</strong> and wire Ethernet (RJ-45) to trace reachability.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              <label className="space-y-1">
                <span className="block text-[10px] text-[var(--ng-muted)]">From</span>
                <select
                  value={pduFrom}
                  onChange={(e) => onChangeFrom(e.target.value)}
                  className="w-full px-1.5 py-1 rounded bg-[var(--ng-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                >
                  {devices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="block text-[10px] text-[var(--ng-muted)]">To</span>
                <select
                  value={pduTo}
                  onChange={(e) => onChangeTo(e.target.value)}
                  className="w-full px-1.5 py-1 rounded bg-[var(--ng-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                >
                  {devices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="block text-[10px] text-[var(--ng-muted)]">Protocol</span>
                <select
                  value={pduProto}
                  onChange={(e) => onChangeProto(e.target.value as 'icmp' | 'tcp' | 'udp')}
                  className="w-full px-1.5 py-1 rounded bg-[var(--ng-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                >
                  <option value="icmp">ICMP</option>
                  <option value="tcp">TCP :80</option>
                  <option value="udp">UDP :53</option>
                </select>
              </label>
            </div>

            <button
              type="button"
              onClick={onRunSimulation}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Run Simulation ({pduProto.toUpperCase()})</span>
            </button>

            {pduTrace && (
              <div
                className={`rounded-lg p-2.5 border text-[11px] space-y-1.5 ${
                  pduTrace.success
                    ? 'bg-[#10B981]/10 border-[#10B981]/35'
                    : 'bg-[#EF4444]/10 border-[#EF4444]/35'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  {pduTrace.success ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                      <span className="text-[#10B981]">
                        Reachable ({pduTrace.targetIp} · {pduTrace.hops.length} hops)
                      </span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />
                      <span className="text-[#EF4444]">Blocked / Dropped</span>
                    </>
                  )}
                </div>
                {pduTrace.failureReason && (
                  <div className="font-mono text-[10px] text-[#EF4444] break-words">
                    {pduTrace.failureReason}
                  </div>
                )}
                {pduTrace.hops.length > 0 && (
                  <div className="space-y-1 pt-1 border-t border-[var(--ng-border)]">
                    {pduTrace.hops.map((h) => (
                      <div
                        key={h.step}
                        className="flex items-center justify-between gap-2 text-[10px] font-mono text-[var(--ng-muted)]"
                      >
                        <span className="truncate">
                          {h.step}. {h.fromDeviceName}:{h.fromInterface} → {h.toDeviceName}:
                          {h.toInterface}
                        </span>
                        <span
                          className={
                            h.status === 'ok' ? 'text-[#10B981] shrink-0' : 'text-[#EF4444] shrink-0'
                          }
                        >
                          {h.status === 'ok'
                            ? `VLAN ${h.vlanId ?? 1}`
                            : h.dropCategory ?? 'Drop'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </section>

      {/* 3. Selected Node Quick IP / Subnet / VLAN / Zone Editor */}
      {device && (
        <form
          onSubmit={applyQuickConfig}
          className="rounded-xl p-3.5 bg-[var(--ng-surface)] border border-[var(--ng-border)] space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <DeviceArtwork
                catalogId={inferCatalogIdFromDevice(device)}
                alt={device.name}
                className="w-7 h-5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-xs font-semibold text-[var(--ng-text)]">
                  <Sliders className="w-3 h-3 text-[var(--ng-accent)] shrink-0" />
                  <span className="truncate">Quick Node Settings</span>
                </div>
                <div className="text-[10px] font-mono text-[var(--ng-muted)] truncate">
                  {getCatalogDevice(inferCatalogIdFromDevice(device))?.vendorVariant ?? device.type}
                </div>
              </div>
            </div>

            {devices.length > 1 && (
              <select
                value={device.id}
                onChange={(e) => onSelectDevice(e.target.value)}
                className="px-2 py-1 rounded bg-[var(--ng-elevated)] border border-[var(--ng-border)] text-[11px] font-mono text-[var(--ng-text)]"
              >
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <label className="space-y-1">
              <span className="block text-[10px] text-[var(--ng-muted)]">Hostname</span>
              <input
                type="text"
                value={quickHostname}
                onChange={(e) => setQuickHostname(e.target.value)}
                className="w-full px-2 py-1 rounded bg-[var(--ng-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-[10px] text-[var(--ng-muted)]">Interface</span>
              <select
                value={quickIface}
                onChange={(e) => setQuickIface(e.target.value)}
                className="w-full px-2 py-1 rounded bg-[var(--ng-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
              >
                {dataIfaces.map((i) => (
                  <option key={i.name} value={i.name}>
                    {i.name} ({i.adminUp ? 'up' : 'shut'})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[10px] text-[var(--ng-muted)]">IPv4 Address</span>
              <input
                type="text"
                value={quickIp}
                onChange={(e) => setQuickIp(e.target.value)}
                placeholder="192.168.10.10"
                className="w-full px-2 py-1 rounded bg-[var(--ng-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-[10px] text-[var(--ng-muted)]">Subnet Mask</span>
              <input
                type="text"
                value={quickMask}
                onChange={(e) => setQuickMask(e.target.value)}
                placeholder="255.255.255.0"
                className="w-full px-2 py-1 rounded bg-[var(--ng-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
              />
            </label>

            {(device.type === 'pc' || device.type === 'laptop' || device.type === 'server') ? (
              <label className="col-span-2 space-y-1">
                <span className="block text-[10px] text-[var(--ng-muted)]">Default Gateway</span>
                <input
                  type="text"
                  value={quickGw}
                  onChange={(e) => setQuickGw(e.target.value)}
                  placeholder="192.168.10.1"
                  className="w-full px-2 py-1 rounded bg-[var(--ng-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                />
              </label>
            ) : (
              <>
                {(device.type === 'l2switch' || device.type === 'l3switch') && (
                  <label className="space-y-1">
                    <span className="block text-[10px] text-[var(--ng-muted)]">Access VLAN</span>
                    <input
                      type="number"
                      min={1}
                      max={4094}
                      value={quickVlan}
                      onChange={(e) => setQuickVlan(e.target.value)}
                      className="w-full px-2 py-1 rounded bg-[var(--ng-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                    />
                  </label>
                )}
                <label
                  className={`space-y-1 ${
                    device.type === 'l2switch' || device.type === 'l3switch' ? '' : 'col-span-2'
                  }`}
                >
                  <span className="block text-[10px] text-[var(--ng-muted)]">Zone / Label</span>
                  <input
                    type="text"
                    value={quickZone}
                    onChange={(e) => setQuickZone(e.target.value)}
                    placeholder="Zone: LAN / DMZ / WAN"
                    className="w-full px-2 py-1 rounded bg-[var(--ng-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                  />
                </label>
              </>
            )}
          </div>

          {fieldErr && <div className="text-[11px] text-[#EF4444]">{fieldErr}</div>}

          <div className="flex items-center justify-between gap-2 pt-1">
            {quickIface && device.interfaces[quickIface] && (
              <button
                type="button"
                onClick={() =>
                  onToggleInterfaceAdmin(
                    device.id,
                    quickIface,
                    !device.interfaces[quickIface].adminUp
                  )
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border ${
                  device.interfaces[quickIface].adminUp
                    ? 'border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981]'
                    : 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#EF4444]'
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                <span>{device.interfaces[quickIface].adminUp ? 'Port UP' : 'Port SHUT'}</span>
              </button>
            )}

            <button
              type="submit"
              className="ml-auto px-3 py-1 rounded text-[11px] font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white"
            >
              Apply Settings
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
