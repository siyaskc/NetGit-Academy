import React, { useEffect, useMemo, useState } from 'react';
import {
  Cable,
  Network,
  Plus,
  Route,
  Save,
  Scissors,
  Shield,
  Trash2,
} from 'lucide-react';
import { AclRule, CableType, DeviceState, FirewallPolicy, NetworkState } from '@netgit/engine';
import {
  computeOspfNeighbors,
  computeStpSummary,
  deviceTypeLabel,
  findPeerEndpoint,
  getInterfaceStatus,
  getRoutingTable,
  isConsolePort,
  isInterfaceUp,
  isLinkUp,
} from '@netgit/engine';
import { isValidIp, isValidMask } from '@netgit/engine';
import { getPortLedColor } from './HardwareChassis';

export type VisualTabMode = 'ports' | 'ip_vlans' | 'firewall' | 'routing' | 'cables';

interface VisualConfigPanelProps {
  mode: VisualTabMode;
  state: NetworkState;
  selectedDeviceId: string;
  selectedPortName?: string;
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
  onUpdateInterfaceIp: (
    deviceId: string,
    ifaceName: string,
    ip: string,
    mask: string
  ) => void;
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
}

export const VisualConfigPanel: React.FC<VisualConfigPanelProps> = ({
  mode,
  state,
  selectedDeviceId,
  selectedPortName,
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
}) => {
  const devices = Object.values(state.devices);
  const device: DeviceState | undefined = state.devices[selectedDeviceId] ?? devices[0];
  const stp = useMemo(() => computeStpSummary(state), [state]);

  const [hostnameInput, setHostnameInput] = useState('');
  const [selectedIpIface, setSelectedIpIface] = useState('');
  const [ipInput, setIpInput] = useState('');
  const [maskInput, setMaskInput] = useState('255.255.255.0');
  const [gwInput, setGwInput] = useState('');
  const [dnsInput, setDnsInput] = useState('');
  const [ipError, setIpError] = useState<string | null>(null);

  const [newVlanId, setNewVlanId] = useState('10');
  const [newVlanName, setNewVlanName] = useState('ENG');

  const [routePrefix, setRoutePrefix] = useState('');
  const [routeMask, setRouteMask] = useState('255.255.255.0');
  const [routeHop, setRouteHop] = useState('');
  const [routeError, setRouteError] = useState<string | null>(null);

  // OSPF visual builder
  const [ospfRid, setOspfRid] = useState('');
  const [ospfNet, setOspfNet] = useState('');
  const [ospfWild, setOspfWild] = useState('0.0.0.255');
  const [ospfArea, setOspfArea] = useState('0');

  // Firewall / ACL visual builder
  const [aclId, setAclId] = useState('100');
  const [aclType, setAclType] = useState<'standard' | 'extended'>('extended');
  const [aclAction, setAclAction] = useState<'permit' | 'deny'>('deny');
  const [aclProto, setAclProto] = useState<'ip' | 'icmp' | 'tcp' | 'udp'>('tcp');
  const [aclSrc, setAclSrc] = useState('192.168.10.20');
  const [aclDst, setAclDst] = useState('10.10.10.100');
  const [aclPort, setAclPort] = useState('80');
  const [aclIface, setAclIface] = useState('Gi0/0');
  const [aclDir, setAclDir] = useState<'in' | 'out'>('in');
  const [fwName, setFwName] = useState('LAN-to-WAN');
  const [fwSrcIntf, setFwSrcIntf] = useState('Gi0/0');
  const [fwDstIntf, setFwDstIntf] = useState('Gi0/1');
  const [fwAction, setFwAction] = useState<'accept' | 'deny'>('accept');
  const [fwNat, setFwNat] = useState(true);

  const [descDrafts, setDescDrafts] = useState<Record<string, string>>({});
  const [allowedVlanDrafts, setAllowedVlanDrafts] = useState<Record<string, string>>({});

  // Cable builder
  const [cableFromDev, setCableFromDev] = useState(device?.id ?? '');
  const [cableFromPort, setCableFromPort] = useState('');
  const [cableToDev, setCableToDev] = useState('');
  const [cableToPort, setCableToPort] = useState('');
  const [cableType, setCableType] = useState<CableType>('ethernet');

  useEffect(() => {
    if (!device) return;
    setHostnameInput(device.name);
    const ipCapableIfaces = Object.values(device.interfaces).filter((i) => !isConsolePort(i.name));
    const preferred =
      (selectedPortName && device.interfaces[selectedPortName] ? selectedPortName : undefined) ??
      ipCapableIfaces.find((i) => i.ipAddress)?.name ??
      ipCapableIfaces[0]?.name ??
      '';
    setSelectedIpIface(preferred);
    const targetIface = device.interfaces[preferred];
    setIpInput(targetIface?.ipAddress ?? '');
    setMaskInput(targetIface?.subnetMask ?? '255.255.255.0');
    setGwInput(device.defaultGateway ?? '');
    setDnsInput(device.dnsServer ?? '');
    setOspfRid(device.ospf?.routerId ?? '');
    setAclIface(ipCapableIfaces[0]?.name ?? 'Gi0/0');
    setIpError(null);
    setDescDrafts({});
    setAllowedVlanDrafts({});
  }, [device?.id, selectedPortName]);

  useEffect(() => {
    if (!device || !selectedIpIface) return;
    const iface = device.interfaces[selectedIpIface];
    setIpInput(iface?.ipAddress ?? '');
    setMaskInput(iface?.subnetMask ?? '255.255.255.0');
    setIpError(null);
  }, [selectedIpIface, device?.id]);

  useEffect(() => {
    const devIds = Object.keys(state.devices);
    if (devIds.length === 0) return;
    const fId = state.devices[cableFromDev] ? cableFromDev : devIds[0];
    const tId =
      state.devices[cableToDev] && cableToDev !== fId
        ? cableToDev
        : devIds.find((id) => id !== fId) ?? devIds[0];
    setCableFromDev(fId);
    setCableToDev(tId);
    const fPorts = Object.keys(state.devices[fId]?.interfaces ?? {}).filter(
      (p) =>
        !p.startsWith('Vlan') &&
        !p.startsWith('Loopback') &&
        (cableType === 'console' || !isConsolePort(p))
    );
    const tPorts = Object.keys(state.devices[tId]?.interfaces ?? {}).filter(
      (p) =>
        !p.startsWith('Vlan') &&
        !p.startsWith('Loopback') &&
        (cableType === 'console' || !isConsolePort(p))
    );
    if (!fPorts.includes(cableFromPort)) setCableFromPort(fPorts[0] ?? '');
    if (!tPorts.includes(cableToPort)) setCableToPort(tPorts[0] ?? '');
  }, [state.devices, cableFromDev, cableToDev, cableType]);

  if (!device) {
    return (
      <div className="p-4 text-xs text-[var(--ng-text-muted)]">
        Select a device on the rack canvas to inspect its configuration.
      </div>
    );
  }

  const isSwitch = device.type === 'l2switch' || device.type === 'l3switch';
  const isEndHost = device.type === 'pc' || device.type === 'laptop' || device.type === 'server';
  const routingTable = getRoutingTable(state, device.id);
  const ospfNeighbors = computeOspfNeighbors(state, device.id);

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Device Quick Selector */}
      <div className="px-3 py-2 border-b border-[var(--ng-border)] bg-[var(--ng-surface)] flex items-center justify-between gap-2 shrink-0 flex-wrap">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {devices.map((d) => {
            const active = d.id === device.id;
            const anyUp = Object.keys(d.interfaces).some(
              (iname) => !isConsolePort(iname) && isInterfaceUp(state, d.id, iname)
            );
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => onSelectDevice(d.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors shrink-0 ${
                  active
                    ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)] text-[var(--ng-text)]'
                    : 'bg-[var(--ng-surface-elevated)] border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${anyUp ? 'bg-[#10B981]' : 'bg-[#EF4444]'}`} />
                <span>{d.name}</span>
              </button>
            );
          })}
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[var(--ng-text-muted)]">
          {deviceTypeLabel(device.type)}
          {isSwitch ? ` · STP Pri ${device.stpPriority}` : ''}
        </span>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {mode === 'ports' && (
          <div className="space-y-2">
            {Object.values(device.interfaces).map((iface) => {
              const st = getInterfaceStatus(state, device.id, iface.name);
              const led = getPortLedColor(state, stp, device, iface.name);
              const peer = findPeerEndpoint(state, device.id, iface.name);
              const stpPort = stp.portStates[`${device.id}:${iface.name}`];
              const isHighlighted = selectedPortName === iface.name;
              const isVirtual =
                iface.name.startsWith('Vlan') ||
                iface.name.startsWith('Loopback') ||
                iface.name.includes('.');
              const isCon = isConsolePort(iface.name);
              const descVal = descDrafts[iface.name] ?? iface.description ?? '';
              const allowedVal =
                allowedVlanDrafts[iface.name] ??
                (iface.trunkAllowedVlans ? iface.trunkAllowedVlans.join(',') : 'all');

              return (
                <div
                  key={iface.name}
                  className={`rounded-lg p-3 border transition-colors space-y-2 ${
                    isHighlighted
                      ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)]'
                      : 'bg-[var(--ng-surface-elevated)] border-[var(--ng-border)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: led.led }} />
                      <span className="font-mono text-xs font-semibold text-[var(--ng-text)]">{iface.name}</span>
                      <span className="text-[11px] font-mono text-[var(--ng-text-muted)]">{iface.speed ?? '1000Mbps'}</span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                          isCon && peer
                            ? 'bg-[#38BDF8]/10 border-[#38BDF8]/30 text-[#38BDF8]'
                            : st.lineUp && iface.adminUp
                              ? stpPort?.state === 'BLK'
                                ? 'bg-[#F59E0B]/10 border-[#F59E0B]/30 text-[#F59E0B]'
                                : 'bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]'
                              : 'bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]'
                        }`}
                      >
                        {isCon
                          ? peer
                            ? 'console active'
                            : 'unplugged'
                          : stpPort?.state === 'BLK'
                            ? `BLK (${stpPort.role})`
                            : `${st.statusText}/${st.protocolText}`}
                      </span>
                      {iface.ipAddress && (
                        <span className="text-[11px] font-mono text-[#10B981]">{iface.ipAddress}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {peer && !isVirtual && (
                        <button
                          type="button"
                          onClick={() => onDisconnectLink(peer.link.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] border border-[var(--ng-border)] bg-[var(--ng-surface-elevated)] text-[var(--ng-text-muted)] hover:text-[#EF4444]"
                        >
                          <Scissors className="w-3 h-3" />
                          <span>{state.devices[peer.deviceId]?.name}:{peer.interfaceName}</span>
                        </button>
                      )}
                      {!isCon && (
                        <button
                          type="button"
                          onClick={() => onTogglePortAdmin(device.id, iface.name, !iface.adminUp)}
                          className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors ${
                            iface.adminUp
                              ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981] hover:bg-[#EF4444]/15 hover:border-[#EF4444]/40 hover:text-[#EF4444]'
                              : 'bg-[#EF4444]/15 border-[#EF4444]/40 text-[#EF4444] hover:bg-[#10B981]/15 hover:border-[#10B981]/40 hover:text-[#10B981]'
                          }`}
                        >
                          {iface.adminUp ? 'Admin Up' : 'Shutdown'}
                        </button>
                      )}
                    </div>
                  </div>

                  {isSwitch && !isVirtual && !isCon && iface.switchportMode !== 'routed' && (
                    <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-[var(--ng-border)] text-[11px]">
                      <label className="flex items-center gap-1.5 text-[var(--ng-text-muted)]">
                        <span>Mode</span>
                        <select
                          value={iface.switchportMode ?? 'access'}
                          onChange={(e) =>
                            onUpdateSwitchport(device.id, iface.name, {
                              mode: e.target.value as 'access' | 'trunk',
                              accessVlan: iface.accessVlan ?? 1,
                              trunkAllowedVlans: iface.trunkAllowedVlans,
                            })
                          }
                          className="px-2 py-0.5 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[var(--ng-text)] font-mono"
                        >
                          <option value="access">access</option>
                          <option value="trunk">trunk</option>
                        </select>
                      </label>

                      {(iface.switchportMode ?? 'access') === 'access' ? (
                        <>
                          <label className="flex items-center gap-1.5 text-[var(--ng-text-muted)]">
                            <span>VLAN</span>
                            <input
                              type="number"
                              min={1}
                              max={4094}
                              value={iface.accessVlan ?? 1}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                if (v >= 1 && v <= 4094) {
                                  onUpdateSwitchport(device.id, iface.name, { mode: 'access', accessVlan: v });
                                }
                              }}
                              className="w-16 px-2 py-0.5 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[var(--ng-text)] font-mono"
                            />
                          </label>
                          <label className="inline-flex items-center gap-1.5 text-[var(--ng-text-muted)] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(iface.portfast)}
                              onChange={(e) =>
                                onUpdateSwitchport(device.id, iface.name, {
                                  mode: 'access',
                                  accessVlan: iface.accessVlan ?? 1,
                                  portfast: e.target.checked,
                                })
                              }
                              className="accent-[var(--ng-accent)]"
                            />
                            <span>PortFast</span>
                          </label>
                        </>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[var(--ng-text-muted)]">Allowed VLANs</span>
                          <input
                            type="text"
                            value={allowedVal}
                            onChange={(e) =>
                              setAllowedVlanDrafts((d) => ({ ...d, [iface.name]: e.target.value }))
                            }
                            placeholder="10,20 or all"
                            className="w-28 px-2 py-0.5 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[var(--ng-text)] font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const raw = allowedVal.trim().toLowerCase();
                              const list =
                                !raw || raw === 'all'
                                  ? undefined
                                  : raw
                                      .split(',')
                                      .map((n) => Number(n.trim()))
                                      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 4094);
                              onUpdateSwitchport(device.id, iface.name, {
                                mode: 'trunk',
                                trunkAllowedVlans: list,
                              });
                            }}
                            className="px-2 py-0.5 rounded bg-[var(--ng-surface-elevated)] hover:bg-[var(--ng-accent-soft)] text-[var(--ng-text)] border border-[var(--ng-border)]"
                          >
                            Apply
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {!isCon && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                      <input
                        type="text"
                        value={descVal}
                        onChange={(e) =>
                          setDescDrafts((d) => ({ ...d, [iface.name]: e.target.value }))
                        }
                        placeholder="Interface description (e.g. Uplink to SW1)"
                        className="flex-1 min-w-[160px] px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] focus:border-[var(--ng-accent)] focus:outline-none text-[11px] font-mono text-[var(--ng-text)] placeholder:text-[var(--ng-text-muted)]/40"
                      />
                      <button
                        type="button"
                        onClick={() => onUpdatePortDescription(device.id, iface.name, descVal)}
                        className="px-2.5 py-1 rounded bg-[var(--ng-surface-elevated)] hover:bg-[var(--ng-accent-soft)] border border-[var(--ng-border)] text-[var(--ng-text)] shrink-0"
                      >
                        Set Desc
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {mode === 'ip_vlans' && (
          <div className="space-y-3.5">
            <div className="rounded-lg p-3 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[var(--ng-text-muted)]">Hostname</span>
                <input
                  type="text"
                  value={hostnameInput}
                  onChange={(e) => setHostnameInput(e.target.value)}
                  className="w-36 px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-xs text-[var(--ng-text)]"
                />
                <button
                  type="button"
                  onClick={() => hostnameInput.trim() && onSetHostname(device.id, hostnameInput.trim())}
                  className="px-2.5 py-1 rounded text-[11px] font-medium bg-[var(--ng-surface-elevated)] hover:bg-[var(--ng-accent-soft)] border border-[var(--ng-border)] text-[var(--ng-text)]"
                >
                  Apply
                </button>
              </div>

              <div className="flex items-center gap-2">
                {device.type === 'l3switch' && (
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--ng-text)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={device.ipRouting}
                      onChange={(e) => onToggleIpRouting(device.id, e.target.checked)}
                      className="accent-[var(--ng-accent)]"
                    />
                    <span>IP Routing</span>
                  </label>
                )}
                {!isEndHost && (
                  <button
                    type="button"
                    onClick={() => onSaveConfig(device.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium border transition-colors ${
                      device.startupConfigSaved
                        ? 'bg-[#10B981]/15 border-[#10B981]/35 text-[#10B981]'
                        : 'bg-[var(--ng-surface-elevated)] border-[var(--ng-border)] text-[var(--ng-text)] hover:border-[var(--ng-accent)]'
                    }`}
                  >
                    <Save className="w-3 h-3" />
                    <span>{device.startupConfigSaved ? 'Saved to NVRAM' : 'Save Config'}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-lg p-3 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--ng-text)]">
                  {isEndHost ? 'NIC IPv4 & Gateway Settings' : 'Interface IPv4 Configuration'}
                </span>
                {(!isEndHost || Object.keys(device.interfaces).filter((n) => !isConsolePort(n)).length > 1) && (
                  <select
                    value={selectedIpIface}
                    onChange={(e) => setSelectedIpIface(e.target.value)}
                    className="px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-xs text-[var(--ng-text)]"
                  >
                    {Object.keys(device.interfaces)
                      .filter((n) => !isConsolePort(n))
                      .map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <label className="space-y-1">
                  <span className="block text-[10px] text-[var(--ng-text-muted)]">IPv4 Address</span>
                  <input
                    type="text"
                    value={ipInput}
                    onChange={(e) => setIpInput(e.target.value)}
                    placeholder="192.168.10.10"
                    className="w-full px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-xs text-[var(--ng-text)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[10px] text-[var(--ng-text-muted)]">Subnet Mask</span>
                  <input
                    type="text"
                    value={maskInput}
                    onChange={(e) => setMaskInput(e.target.value)}
                    placeholder="255.255.255.0"
                    className="w-full px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-xs text-[var(--ng-text)]"
                  />
                </label>
                {isEndHost && (
                  <>
                    <label className="space-y-1">
                      <span className="block text-[10px] text-[var(--ng-text-muted)]">Default Gateway</span>
                      <input
                        type="text"
                        value={gwInput}
                        onChange={(e) => setGwInput(e.target.value)}
                        placeholder="192.168.10.1"
                        className="w-full px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-xs text-[var(--ng-text)]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="block text-[10px] text-[var(--ng-text-muted)]">DNS Server</span>
                      <input
                        type="text"
                        value={dnsInput}
                        onChange={(e) => setDnsInput(e.target.value)}
                        placeholder="8.8.8.8"
                        className="w-full px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-xs text-[var(--ng-text)]"
                      />
                    </label>
                  </>
                )}
              </div>

              {ipError && <div className="text-[11px] text-[#EF4444]">{ipError}</div>}

              <div className="flex items-center justify-end gap-2">
                {isEndHost && (
                  <button
                    type="button"
                    onClick={() => onRequestDhcp(device.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border border-[var(--ng-border)] bg-[var(--ng-surface-elevated)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]"
                  >
                    <Network className="w-3 h-3" />
                    <span>Request DHCP</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!isValidIp(ipInput) || !isValidMask(maskInput)) {
                      setIpError('Enter valid IPv4 address and subnet mask.');
                      return;
                    }
                    if (isEndHost) {
                      if (gwInput.trim() && !isValidIp(gwInput.trim())) {
                        setIpError('Default gateway must be a valid IPv4 address.');
                        return;
                      }
                      if (dnsInput.trim() && !isValidIp(dnsInput.trim())) {
                        setIpError('DNS server must be a valid IPv4 address.');
                        return;
                      }
                      setIpError(null);
                      onApplyPcSettings(device.id, {
                        ipAddress: ipInput.trim(),
                        subnetMask: maskInput.trim(),
                        defaultGateway: gwInput.trim() || undefined,
                        dnsServer: dnsInput.trim() || undefined,
                      });
                    } else if (selectedIpIface) {
                      setIpError(null);
                      onUpdateInterfaceIp(device.id, selectedIpIface, ipInput.trim(), maskInput.trim());
                    }
                  }}
                  className="px-3 py-1 rounded text-[11px] font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white"
                >
                  Apply IP Settings
                </button>
              </div>
            </div>

            {isSwitch && (
              <div className="rounded-lg p-3 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] space-y-2.5">
                <div className="text-xs font-semibold text-[var(--ng-text)]">VLAN Database</div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.values(device.vlans)
                    .sort((a, b) => a.id - b.id)
                    .map((v) => (
                      <span
                        key={v.id}
                        className="px-2 py-0.5 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[11px] font-mono text-[var(--ng-text)]"
                      >
                        VLAN {v.id} · <span className="text-[var(--ng-accent)]">{v.name}</span>
                      </span>
                    ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="number"
                    min={2}
                    max={4094}
                    value={newVlanId}
                    onChange={(e) => setNewVlanId(e.target.value)}
                    className="w-20 px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-xs text-[var(--ng-text)]"
                  />
                  <input
                    type="text"
                    value={newVlanName}
                    onChange={(e) => setNewVlanName(e.target.value)}
                    placeholder="VLAN Name (e.g. ENG)"
                    className="flex-1 min-w-[120px] px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-xs text-[var(--ng-text)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const vid = Number(newVlanId);
                      if (vid >= 1 && vid <= 4094) {
                        onUpsertVlan(device.id, vid, newVlanName);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add VLAN</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'firewall' && (
          <div className="space-y-3.5">
            {/* FortiGate Stateful Firewall Policies (Synced with `config firewall policy`) */}
            {(device.type === 'firewall' || (device.firewallPolicies?.length ?? 0) > 0) && (
              <div className="rounded-lg p-3 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
                    <Shield className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
                    <span>Stateful Firewall Policies</span>
                  </div>
                  <span className="text-[10px] font-mono text-[var(--ng-text-muted)]">
                    CLI: config firewall policy
                  </span>
                </div>

                {onUpsertFirewallPolicy && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <input
                      type="text"
                      value={fwName}
                      onChange={(e) => setFwName(e.target.value)}
                      placeholder="Policy name"
                      className="w-28 px-2 py-1 rounded bg-[var(--ng-surface)] border border-[var(--ng-border)] text-[var(--ng-text)]"
                    />
                    <input
                      type="text"
                      value={fwSrcIntf}
                      onChange={(e) => setFwSrcIntf(e.target.value)}
                      placeholder="srcintf (Gi0/0)"
                      className="w-24 px-2 py-1 rounded bg-[var(--ng-surface)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                    />
                    <input
                      type="text"
                      value={fwDstIntf}
                      onChange={(e) => setFwDstIntf(e.target.value)}
                      placeholder="dstintf (Gi0/1)"
                      className="w-24 px-2 py-1 rounded bg-[var(--ng-surface)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                    />
                    <select
                      value={fwAction}
                      onChange={(e) => setFwAction(e.target.value as 'accept' | 'deny')}
                      className="px-2 py-1 rounded bg-[var(--ng-surface)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                    >
                      <option value="accept">accept</option>
                      <option value="deny">deny</option>
                    </select>
                    <label className="inline-flex items-center gap-1 text-[11px] text-[var(--ng-text)]">
                      <input
                        type="checkbox"
                        checked={fwNat}
                        onChange={(e) => setFwNat(e.target.checked)}
                      />
                      <span>NAT</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const existing = device.firewallPolicies ?? [];
                        const nextId = existing.reduce((mx, p) => Math.max(mx, p.id), 0) + 1;
                        onUpsertFirewallPolicy(device.id, {
                          id: nextId,
                          name: fwName.trim() || `Policy-${nextId}`,
                          srcintf: fwSrcIntf.trim() || 'any',
                          dstintf: fwDstIntf.trim() || 'any',
                          srcaddr: 'all',
                          dstaddr: 'all',
                          action: fwAction,
                          service: 'ALL',
                          nat: fwNat,
                          enabled: true,
                        });
                      }}
                      className="px-2.5 py-1 rounded bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white font-semibold"
                    >
                      Add Policy
                    </button>
                  </div>
                )}

                {(device.firewallPolicies?.length ?? 0) === 0 ? (
                  <div className="text-[11px] text-[var(--ng-text-muted)]">
                    No firewall policies configured yet. Run{' '}
                    <code className="font-mono text-[var(--ng-accent)]">config firewall policy</code> in Console or add one above.
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--ng-border)] rounded border border-[var(--ng-border)] overflow-hidden">
                    {device.firewallPolicies.map((pol) => (
                      <div
                        key={pol.id}
                        className="px-2.5 py-1.5 bg-[var(--ng-surface)] flex items-center justify-between gap-2 text-[11px] font-mono"
                      >
                        <div className="min-w-0 truncate">
                          <span className="text-[var(--ng-text-muted)] mr-1.5">#{pol.id}</span>
                          <span className="text-[var(--ng-text)]">
                            {pol.srcintf} &rarr; {pol.dstintf}
                          </span>
                          <span className="text-[var(--ng-text-muted)] ml-1.5">
                            ({pol.srcaddr} &rarr; {pol.dstaddr})
                            {pol.nat ? ' NAT' : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {onToggleFirewallPolicy && (
                            <button
                              type="button"
                              onClick={() => onToggleFirewallPolicy(device.id, pol.id)}
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                pol.action === 'accept'
                                  ? 'bg-[#10B981]/15 text-[#047857]'
                                  : 'bg-[#EF4444]/15 text-[#DC2626]'
                              }`}
                            >
                              {pol.action}
                            </button>
                          )}
                          {onRemoveFirewallPolicy && (
                            <button
                              type="button"
                              onClick={() => onRemoveFirewallPolicy(device.id, pol.id)}
                              className="text-[var(--ng-text-muted)] hover:text-[#EF4444]"
                              aria-label={`Delete policy ${pol.id}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Interface ACL Binding */}
            <div className="rounded-lg p-3 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
                <Shield className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>Firewall / ACL Interface Binding</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <select
                  value={aclIface}
                  onChange={(e) => setAclIface(e.target.value)}
                  className="px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                >
                  {Object.keys(device.interfaces)
                    .filter((n) => !isConsolePort(n))
                    .map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                </select>
                <select
                  value={aclDir}
                  onChange={(e) => setAclDir(e.target.value as 'in' | 'out')}
                  className="px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                >
                  <option value="in">inbound (in)</option>
                  <option value="out">outbound (out)</option>
                </select>
                <input
                  type="text"
                  value={aclId}
                  onChange={(e) => setAclId(e.target.value)}
                  placeholder="ACL ID (10 / 100)"
                  className="w-28 px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                />
                <button
                  type="button"
                  onClick={() => aclId.trim() && onBindInterfaceAcl(device.id, aclIface, aclDir, aclId.trim())}
                  className="px-2.5 py-1 rounded bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white font-semibold"
                >
                  Bind
                </button>
                <button
                  type="button"
                  onClick={() => onBindInterfaceAcl(device.id, aclIface, aclDir, undefined)}
                  className="px-2 py-1 rounded border border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[#EF4444]"
                >
                  Unbind
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                {Object.values(device.interfaces)
                  .filter((i) => i.aclIn || i.aclOut)
                  .map((i) => (
                    <span
                      key={i.name}
                      className="px-2 py-0.5 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[var(--ng-text)]"
                    >
                      {i.name}: {i.aclIn ? `in=${i.aclIn} ` : ''}
                      {i.aclOut ? `out=${i.aclOut}` : ''}
                    </span>
                  ))}
              </div>
            </div>

            {/* Add Firewall / ACL Rule */}
            <div className="rounded-lg p-3 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] space-y-2">
              <div className="text-xs font-semibold text-[var(--ng-text)]">Add Packet Filter Rule</div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <input
                  type="text"
                  value={aclId}
                  onChange={(e) => setAclId(e.target.value)}
                  placeholder="ACL ID"
                  className="w-16 px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                />
                <select
                  value={aclType}
                  onChange={(e) => setAclType(e.target.value as 'standard' | 'extended')}
                  className="px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                >
                  <option value="standard">Standard</option>
                  <option value="extended">Extended</option>
                </select>
                <select
                  value={aclAction}
                  onChange={(e) => setAclAction(e.target.value as 'permit' | 'deny')}
                  className="px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                >
                  <option value="deny">deny</option>
                  <option value="permit">permit</option>
                </select>
                {aclType === 'extended' && (
                  <select
                    value={aclProto}
                    onChange={(e) => setAclProto(e.target.value as 'ip' | 'icmp' | 'tcp' | 'udp')}
                    className="px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                  >
                    <option value="ip">ip</option>
                    <option value="icmp">icmp</option>
                    <option value="tcp">tcp</option>
                    <option value="udp">udp</option>
                  </select>
                )}
                <input
                  type="text"
                  value={aclSrc}
                  onChange={(e) => setAclSrc(e.target.value)}
                  placeholder="Source IP or any"
                  className="w-32 px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                />
                {aclType === 'extended' && (
                  <>
                    <input
                      type="text"
                      value={aclDst}
                      onChange={(e) => setAclDst(e.target.value)}
                      placeholder="Dest IP or any"
                      className="w-32 px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                    />
                    <input
                      type="text"
                      value={aclPort}
                      onChange={(e) => setAclPort(e.target.value)}
                      placeholder="Port (opt)"
                      className="w-20 px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                    />
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const src = aclSrc.trim() || 'any';
                    const dst = aclDst.trim() || 'any';
                    const portNum = aclPort.trim() ? Number(aclPort.trim()) : undefined;
                    onAddAclRule(device.id, aclId.trim() || '100', aclType, {
                      action: aclAction,
                      protocol: aclType === 'extended' ? aclProto : undefined,
                      source: src,
                      wildcard: src === 'any' ? undefined : '0.0.0.0',
                      destination: aclType === 'extended' ? dst : undefined,
                      destWildcard: aclType === 'extended' && dst !== 'any' ? '0.0.0.0' : undefined,
                      destPort: aclType === 'extended' && portNum && Number.isInteger(portNum) ? portNum : undefined,
                    });
                  }}
                  className="px-3 py-1 rounded bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white font-semibold"
                >
                  Add Rule
                </button>
              </div>
            </div>

            {/* Active ACL Lists */}
            <div className="space-y-2">
              {Object.values(device.acls).length === 0 ? (
                <div className="text-xs text-[var(--ng-text-muted)]">No firewall / ACL rules configured on {device.name}.</div>
              ) : (
                Object.values(device.acls).map((acl) => (
                  <div key={acl.id} className="rounded-lg border border-[var(--ng-border)] overflow-hidden">
                    <div className="px-3 py-1.5 bg-[var(--ng-surface-elevated)] border-b border-[var(--ng-border)] text-xs font-mono font-semibold text-[var(--ng-text)]">
                      ACL {acl.id} ({acl.type})
                    </div>
                    <div className="divide-y divide-[var(--ng-border)]">
                      {acl.rules.map((r, ri) => (
                        <div
                          key={ri}
                          className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] font-mono bg-[var(--ng-surface-elevated)]"
                        >
                          <span className={r.action === 'permit' ? 'text-[#10B981]' : 'text-[#EF4444]'}>
                            {(ri + 1) * 10} {r.action} {r.protocol ? `${r.protocol} ` : ''}
                            {r.source} {r.destination ? `-> ${r.destination}` : ''}
                            {r.destPort ? ` eq ${r.destPort}` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveAclRule(device.id, acl.id, ri)}
                            className="text-[var(--ng-text-muted)] hover:text-[#EF4444]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {mode === 'routing' && (
          <div className="space-y-3.5">
            {/* Live Routing Table */}
            <div className="rounded-lg border border-[var(--ng-border)] overflow-hidden">
              <div className="px-3 py-2 bg-[var(--ng-surface-elevated)] border-b border-[var(--ng-border)] flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
                <Route className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
                <span>Live Routing Table ({device.name})</span>
              </div>
              {routingTable.length === 0 ? (
                <div className="p-3 text-xs text-[var(--ng-text-muted)]">No active routes in RIB.</div>
              ) : (
                <div className="divide-y divide-[var(--ng-border)] bg-[var(--ng-surface-elevated)]">
                  {routingTable.map((r, idx) => (
                    <div key={idx} className="px-3 py-1.5 flex items-center justify-between text-[11px] font-mono">
                      <div>
                        <span className="text-[var(--ng-accent)] font-semibold mr-2">{r.protocol}</span>
                        <span className="text-[var(--ng-text)]">
                          {r.prefix}/{r.cidr}
                        </span>
                      </div>
                      <div className="text-[var(--ng-text-muted)]">
                        {r.nextHop ? `via ${r.nextHop}` : 'directly connected'}
                        {r.exitInterface ? ` (${r.exitInterface})` : ''} [{r.adminDistance}/{r.metric}]
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Static Routes */}
            {(device.type === 'router' || device.type === 'firewall' || device.ipRouting) && (
              <div className="rounded-lg p-3 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] space-y-2">
                <div className="text-xs font-semibold text-[var(--ng-text)]">Static Routes</div>
                {device.staticRoutes.map((sr, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between px-2.5 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[11px] font-mono"
                  >
                    <span className="text-[var(--ng-text)]">
                      {sr.prefix} {sr.mask} via <span className="text-[#10B981]">{sr.nextHop ?? sr.exitInterface}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveStaticRoute(device.id, sr.prefix, sr.mask)}
                      className="text-[var(--ng-text-muted)] hover:text-[#EF4444]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    type="text"
                    value={routePrefix}
                    onChange={(e) => setRoutePrefix(e.target.value)}
                    placeholder="Prefix 192.168.2.0"
                    className="px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[11px] text-[var(--ng-text)]"
                  />
                  <input
                    type="text"
                    value={routeMask}
                    onChange={(e) => setRouteMask(e.target.value)}
                    placeholder="255.255.255.0"
                    className="px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[11px] text-[var(--ng-text)]"
                  />
                  <div className="flex gap-1">
                    <input
                      type="text"
                      value={routeHop}
                      onChange={(e) => setRouteHop(e.target.value)}
                      placeholder="Next-hop IP"
                      className="flex-1 min-w-0 px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[11px] text-[var(--ng-text)]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!isValidIp(routePrefix) || !isValidMask(routeMask) || !isValidIp(routeHop)) {
                          setRouteError('Invalid prefix, mask, or next-hop IP.');
                          return;
                        }
                        setRouteError(null);
                        onAddStaticRoute(device.id, routePrefix.trim(), routeMask.trim(), routeHop.trim());
                        setRoutePrefix('');
                        setRouteHop('');
                      }}
                      className="px-2.5 py-1 rounded bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white text-[11px] font-semibold shrink-0"
                    >
                      Add
                    </button>
                  </div>
                </div>
                {routeError && <div className="text-[11px] text-[#EF4444]">{routeError}</div>}
              </div>
            )}

            {/* OSPF Configuration */}
            {(device.type === 'router' || device.type === 'l3switch') && (
              <div className="rounded-lg p-3 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--ng-text)]">
                    OSPF Process {device.ospf?.processId ?? 1}
                  </span>
                  <span className="font-mono text-[11px] text-[#10B981]">
                    Neighbors: {ospfNeighbors.length} FULL
                  </span>
                </div>
                {device.ospf?.networks.map((n, ni) => (
                  <div
                    key={ni}
                    className="flex items-center justify-between px-2.5 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[11px] font-mono"
                  >
                    <span>
                      network {n.network} {n.wildcard} area {n.area}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveOspfNetwork(device.id, ni)}
                      className="text-[var(--ng-text-muted)] hover:text-[#EF4444]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <input
                    type="text"
                    value={ospfRid}
                    onChange={(e) => setOspfRid(e.target.value)}
                    placeholder="Router-ID (opt)"
                    className="w-28 px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                  />
                  <input
                    type="text"
                    value={ospfNet}
                    onChange={(e) => setOspfNet(e.target.value)}
                    placeholder="Network 10.0.12.0"
                    className="w-32 px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                  />
                  <input
                    type="text"
                    value={ospfWild}
                    onChange={(e) => setOspfWild(e.target.value)}
                    placeholder="Wildcard 0.0.0.3"
                    className="w-28 px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={ospfArea}
                    onChange={(e) => setOspfArea(e.target.value)}
                    className="w-16 px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (isValidIp(ospfNet) && isValidIp(ospfWild)) {
                        onAddOspfNetwork(
                          device.id,
                          1,
                          ospfNet.trim(),
                          ospfWild.trim(),
                          Number(ospfArea) || 0,
                          ospfRid.trim() || undefined
                        );
                        setOspfNet('');
                      }
                    }}
                    className="px-2.5 py-1 rounded bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white font-semibold"
                  >
                    Add Network
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'cables' && (
          <div className="space-y-3">
            <div className="rounded-lg p-3 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
                <Cable className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
                <span>Patch Panel Connector</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <select
                  value={cableFromDev}
                  onChange={(e) => setCableFromDev(e.target.value)}
                  className="px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[var(--ng-text)] font-mono"
                >
                  {devices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <select
                  value={cableFromPort}
                  onChange={(e) => setCableFromPort(e.target.value)}
                  className="px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[var(--ng-text)] font-mono"
                >
                  {Object.keys(state.devices[cableFromDev]?.interfaces ?? {})
                    .filter(
                      (p) =>
                        !p.startsWith('Vlan') &&
                        !p.startsWith('Loopback') &&
                        (cableType === 'console' || !isConsolePort(p))
                    )
                    .map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                </select>
                <span className="text-[var(--ng-text-muted)] font-mono px-0.5">→</span>
                <select
                  value={cableToDev}
                  onChange={(e) => setCableToDev(e.target.value)}
                  className="px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[var(--ng-text)] font-mono"
                >
                  {devices
                    .filter((d) => d.id !== cableFromDev)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                </select>
                <select
                  value={cableToPort}
                  onChange={(e) => setCableToPort(e.target.value)}
                  className="px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[var(--ng-text)] font-mono"
                >
                  {Object.keys(state.devices[cableToDev]?.interfaces ?? {})
                    .filter(
                      (p) =>
                        !p.startsWith('Vlan') &&
                        !p.startsWith('Loopback') &&
                        (cableType === 'console' || !isConsolePort(p))
                    )
                    .map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                </select>
                <select
                  value={cableType}
                  onChange={(e) => setCableType(e.target.value as CableType)}
                  className="px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[var(--ng-text)] font-mono"
                >
                  <option value="patch">Patch</option>
                  <option value="ethernet">Ethernet</option>
                  <option value="trunk">Trunk (802.1Q)</option>
                  <option value="serial">Serial</option>
                  <option value="crossover">Crossover</option>
                  <option value="fiber">Fiber</option>
                  <option value="console">Console</option>
                  <option value="wireless">Wireless</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (cableFromDev && cableFromPort && cableToDev && cableToPort) {
                      onConnectPorts(cableFromDev, cableFromPort, cableToDev, cableToPort, cableType);
                    }
                  }}
                  className="px-3 py-1 rounded bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white font-semibold shrink-0"
                >
                  Plug
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--ng-border)] overflow-hidden">
              <div className="px-3 py-2 bg-[var(--ng-surface-elevated)] border-b border-[var(--ng-border)] text-xs font-semibold text-[var(--ng-text)]">
                Active Physical &amp; Wireless Links ({state.links.length})
              </div>
              {state.links.length === 0 ? (
                <div className="p-3 text-xs text-[var(--ng-text-muted)]">No cables plugged in yet.</div>
              ) : (
                <div className="divide-y divide-[var(--ng-border)]">
                  {state.links.map((link) => {
                    const isCon =
                      link.cableType === 'console' ||
                      isConsolePort(link.fromInterface) ||
                      isConsolePort(link.toInterface);
                    const up = isLinkUp(state, link);
                    const fromDev = state.devices[link.fromDevice];
                    const toDev = state.devices[link.toDevice];
                    const speed = fromDev?.interfaces[link.fromInterface]?.speed ?? '1000Mbps';
                    return (
                      <div
                        key={link.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-mono bg-[var(--ng-surface-elevated)]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isCon ? 'bg-[#38BDF8]' : up ? 'bg-[#10B981]' : 'bg-[#EF4444]'
                            }`}
                          />
                          <span className="text-[var(--ng-text)] truncate">
                            {fromDev?.name}:{link.fromInterface} ↔ {toDev?.name}:{link.toInterface}
                          </span>
                          <span className="text-[var(--ng-text-muted)]">
                            [{link.cableType ?? 'patch'} · {speed}]
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDisconnectLink(link.id)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[#EF4444] shrink-0"
                        >
                          <Scissors className="w-3 h-3" />
                          <span>Unplug</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
