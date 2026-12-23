import React, { useEffect, useMemo, useState } from 'react';
import { Server } from 'lucide-react';
import { resolveDeviceAssetUrls } from '../devices/assetResolver';

interface DeviceArtworkProps {
  catalogId: string;
  alt: string;
  className?: string;
  groundedShadow?: boolean;
}

/**
 * Renders local DSLR-style hardware photo cutouts (`/assets/devices/<id>.webp`)
 * with subtle grounded shadows across both Light and Dark themes.
 */
export const DeviceArtwork: React.FC<DeviceArtworkProps> = ({
  catalogId,
  alt,
  className = 'w-10 h-8',
  groundedShadow = true,
}) => {
  const candidates = useMemo(() => resolveDeviceAssetUrls(catalogId), [catalogId]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [catalogId]);

  if (idx >= candidates.length) {
    return (
      <div
        className={`inline-flex items-center justify-center rounded bg-[var(--ng-elevated)] border border-[var(--ng-border)] text-[var(--ng-muted)] ${className}`}
        aria-label={alt}
      >
        <Server className="w-4 h-4" />
      </div>
    );
  }

  return (
    <img
      src={candidates[idx]}
      alt={alt}
      loading="lazy"
      draggable={false}
      onError={() => setIdx((curr) => curr + 1)}
      className={`object-contain select-none ${
        groundedShadow ? 'drop-shadow-[0_4px_6px_rgba(15,23,42,0.22)]' : ''
      } ${className}`}
    />
  );
};
