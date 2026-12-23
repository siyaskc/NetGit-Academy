import React from 'react';
import {
  Cable,
  LucideIcon,
  Monitor,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Router,
  Scissors,
  Search,
  Server,
  Shield,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { CableType, DeviceState, LabDefinition } from '@netgit/engine';
import {
  CatalogDeviceId,
  CatalogDeviceSpec,
  DEVICE_CATEGORIES,
  DeviceCategory,
} from '../devices/deviceCatalog';
import { DeviceArtwork } from './DeviceArtwork';

export const PALETTE_CATEGORY_META: Array<{
  id: DeviceCategory;
  shortLabel: string;
  icon: LucideIcon;
}> = [
  { id: 'Endpoints', shortLabel: 'Hosts', icon: Monitor },
  { id: 'Switches & Wi-Fi', shortLabel: 'Switches', icon: Network },
  { id: 'Routers & WAN', shortLabel: 'Routers', icon: Router },
  { id: 'Firewalls & SOC', shortLabel: 'Security', icon: Shield },
  { id: 'Servers', shortLabel: 'Servers', icon: Server },
];

export const ADVANCED_CABLE_ITEMS: Array<{ id: CableType; label: string }> = [
  { id: 'ethernet', label: 'Ethernet (RJ-45)' },
  { id: 'trunk', label: 'Trunk (802.1Q)' },
  { id: 'fiber', label: 'Fiber SFP' },
  { id: 'crossover', label: 'Crossover' },
  { id: 'console', label: 'Console (RS-232)' },
  { id: 'serial', label: 'WAN / Serial' },
  { id: 'wireless', label: 'Wireless' },
];

interface DevicePaletteProps {
  railExpanded: boolean;
  setRailExpanded: (expanded: boolean) => void;
  toolMode: 'select' | 'cable' | 'unplug';
  setToolMode: React.Dispatch<React.SetStateAction<'select' | 'cable' | 'unplug'>>;
  cableChoice: CableType;
  setCableChoice: (choice: CableType) => void;
  showAdvancedCables: boolean;
  setShowAdvancedCables: React.Dispatch<React.SetStateAction<boolean>>;
  activeCableLabel: string;
  paletteCategory: 'All' | DeviceCategory;
  setPaletteCategory: (cat: 'All' | DeviceCategory) => void;
  paletteSearch: string;
  setPaletteSearch: (q: string) => void;
  filteredCatalog: CatalogDeviceSpec[];
  selectedDevice?: DeviceState;
  sandboxMode: boolean;
  lab?: LabDefinition;
  onClearCableStart: () => void;
  onAddDevice: (catalogId: CatalogDeviceId) => void;
  onDeleteDevice: (deviceId: string) => void;
}

export const DevicePalette: React.FC<DevicePaletteProps> = ({
  railExpanded,
  setRailExpanded,
  toolMode,
  setToolMode,
  cableChoice,
  setCableChoice,
  showAdvancedCables,
  setShowAdvancedCables,
  activeCableLabel,
  paletteCategory,
  setPaletteCategory,
  paletteSearch,
  setPaletteSearch,
  filteredCatalog,
  selectedDevice,
  sandboxMode,
  lab,
  onClearCableStart,
  onAddDevice,
  onDeleteDevice,
}) => {
  return (
    <aside
      aria-label="Device Palette Rail"
      className={`shrink-0 border-r border-[var(--ng-border)] bg-[var(--ng-surface)] flex flex-col min-h-0 transition-[width] duration-150 ${
        railExpanded ? 'w-[196px]' : 'w-14'
      }`}
    >
      {!railExpanded ? (
        <div className="flex-1 flex flex-col items-center justify-between py-2.5 gap-2">
          <div className="flex flex-col items-center gap-1.5 w-full px-1.5">
            <button
              type="button"
              onClick={() => setRailExpanded(true)}
              title="Expand Device Palette"
              aria-label="Expand Device Palette"
              className="w-9 h-8 rounded-md flex items-center justify-center text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)] transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" strokeWidth={1.75} />
            </button>

            <div className="w-6 h-px bg-[var(--ng-border)] my-0.5" />

            {PALETTE_CATEGORY_META.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setPaletteCategory(cat.id);
                    setRailExpanded(true);
                  }}
                  title={`${cat.shortLabel} (${cat.id})`}
                  aria-label={cat.id}
                  className="w-9 h-8 rounded-md flex items-center justify-center text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)] transition-colors"
                >
                  <Icon className="w-4 h-4" strokeWidth={1.75} />
                </button>
              );
            })}

            <div className="w-6 h-px bg-[var(--ng-border)] my-0.5" />

            <button
              type="button"
              onClick={() => {
                setToolMode((m) => (m === 'cable' ? 'select' : 'cable'));
                onClearCableStart();
              }}
              title={`${activeCableLabel} (Click two ports to wire)`}
              aria-label="Toggle Ethernet Cabling Tool"
              className={`w-9 h-8 rounded-md flex items-center justify-center border transition-colors ${
                toolMode === 'cable'
                  ? 'bg-[var(--ng-accent)] border-[var(--ng-accent)] text-white'
                  : 'border-transparent text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]'
              }`}
            >
              <Cable className="w-4 h-4" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={() => {
                setToolMode((m) => (m === 'unplug' ? 'select' : 'unplug'));
                onClearCableStart();
              }}
              title="Disconnect Link (Click cable or port)"
              aria-label="Unplug Tool"
              className={`w-9 h-8 rounded-md flex items-center justify-center border transition-colors ${
                toolMode === 'unplug'
                  ? 'bg-[#EF4444]/10 border-[#EF4444]/50 text-[#EF4444]'
                  : 'border-transparent text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]'
              }`}
            >
              <Scissors className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          {selectedDevice && (sandboxMode || !lab?.faults?.length) && (
            <button
              type="button"
              onClick={() => onDeleteDevice(selectedDevice.id)}
              title={`Remove ${selectedDevice.name}`}
              aria-label={`Remove ${selectedDevice.name}`}
              className="w-9 h-8 rounded-md flex items-center justify-center text-[var(--ng-muted)] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors"
            >
              <Trash2 className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Rail Header */}
          <div className="px-3 py-2 border-b border-[var(--ng-border)] flex items-center justify-between shrink-0">
            <span className="text-xs font-semibold text-[var(--ng-text)]">Devices</span>
            <button
              type="button"
              onClick={() => setRailExpanded(false)}
              title="Collapse Rail"
              aria-label="Collapse Device Palette"
              className="p-1 rounded text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
            >
              <PanelLeftClose className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Cabling Controls (Ethernet RJ-45 Default) */}
          <div className="p-2.5 border-b border-[var(--ng-border)] space-y-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setToolMode((m) => (m === 'cable' ? 'select' : 'cable'));
                onClearCableStart();
              }}
              className={`w-full inline-flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium border transition-colors ${
                toolMode === 'cable'
                  ? 'bg-[var(--ng-accent)] border-[var(--ng-accent)] text-white'
                  : 'bg-[var(--ng-soft-bg)] border-[var(--ng-border)] text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Cable className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span className="truncate">{activeCableLabel}</span>
              </span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setToolMode((m) => (m === 'unplug' ? 'select' : 'unplug'));
                  onClearCableStart();
                }}
                className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[11px] border transition-colors ${
                  toolMode === 'unplug'
                    ? 'bg-[#EF4444]/10 border-[#EF4444]/50 text-[#EF4444]'
                    : 'bg-[var(--ng-surface)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                <Scissors className="w-3 h-3" />
                <span>Unplug</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAdvancedCables((v) => !v)}
                title="Select Trunk, Console, Fiber, or Serial cables"
                className={`px-2 py-1 rounded text-[11px] border transition-colors ${
                  showAdvancedCables || cableChoice !== 'ethernet'
                    ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)] text-[var(--ng-accent)]'
                    : 'bg-[var(--ng-surface)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3" />
              </button>
            </div>

            {(showAdvancedCables || cableChoice !== 'ethernet') && (
              <select
                value={cableChoice}
                onChange={(e) => {
                  setCableChoice(e.target.value as CableType);
                  setToolMode('cable');
                }}
                aria-label="Cable Media Type"
                className="w-full px-2 py-1 rounded text-[11px] bg-[var(--ng-input-bg)] border border-[var(--ng-border)] text-[var(--ng-text)]"
              >
                {ADVANCED_CABLE_ITEMS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Category Filter & Search */}
          <div className="p-2.5 border-b border-[var(--ng-border)] space-y-2 shrink-0">
            <div className="relative">
              <Search className="w-3 h-3 text-[var(--ng-muted)] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={paletteSearch}
                onChange={(e) => setPaletteSearch(e.target.value)}
                placeholder="Filter hardware..."
                className="w-full pl-6 pr-2 py-1 rounded bg-[var(--ng-input-bg)] border border-[var(--ng-border)] focus:border-[var(--ng-accent)] focus:outline-none text-[11px] text-[var(--ng-text)]"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setPaletteCategory('All')}
                className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                  paletteCategory === 'All'
                    ? 'bg-[var(--ng-accent)] border-[var(--ng-accent)] text-white'
                    : 'bg-[var(--ng-soft-bg)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                All
              </button>
              {DEVICE_CATEGORIES.map((cat) => {
                const short = PALETTE_CATEGORY_META.find((m) => m.id === cat)?.shortLabel ?? cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPaletteCategory(cat)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                      paletteCategory === cat
                        ? 'bg-[var(--ng-accent)] border-[var(--ng-accent)] text-white'
                        : 'bg-[var(--ng-soft-bg)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
                    }`}
                  >
                    {short}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hardware List (Real DSLR Hardware Thumbnails + Subtle Grounded Shadows) */}
          <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
            {filteredCatalog.map((item) => (
              <button
                key={item.id}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/netgit-catalog-device', item.id);
                }}
                onClick={() => onAddDevice(item.id)}
                title={`${item.name} (${item.vendorVariant})`}
                className="w-full px-2 py-1.5 rounded-md border border-transparent hover:border-[var(--ng-border)] hover:bg-[var(--ng-soft-hover)] flex items-center gap-2 text-left cursor-grab active:cursor-grabbing transition-colors"
              >
                <div className="w-9 h-7 rounded bg-[var(--ng-bg)]/80 border border-[var(--ng-border)]/70 flex items-center justify-center p-0.5 shrink-0">
                  <DeviceArtwork
                    catalogId={item.id}
                    alt={item.name}
                    className="w-8 h-6"
                    groundedShadow
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-medium text-[var(--ng-text)] truncate">
                    {item.name}
                  </div>
                </div>
              </button>
            ))}
            {filteredCatalog.length === 0 && (
              <p className="text-[11px] text-[var(--ng-muted)] px-1 py-2">
                No matching devices.
              </p>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
