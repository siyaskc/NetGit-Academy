export function isValidIp(ip: string): boolean {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => {
    if (!/^\d+$/.test(p)) return false;
    if (p.length > 1 && p.startsWith('0')) return false;
    const n = Number(p);
    return n >= 0 && n <= 255;
  });
}

export function ipToInt(ip: string): number {
  const parts = ip.trim().split('.').map(Number);
  return (((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0);
}

export function intToIp(num: number): string {
  const u = num >>> 0;
  return [(u >>> 24) & 255, (u >>> 16) & 255, (u >>> 8) & 255, u & 255].join('.');
}

export function isValidMask(mask: string): boolean {
  if (!isValidIp(mask)) return false;
  const n = ipToInt(mask);
  if (n === 0) return true; // 0.0.0.0 valid for default route
  const inv = (~n) >>> 0;
  return ((inv + 1) & inv) === 0;
}

export function maskToCidr(mask: string): number {
  if (!isValidMask(mask)) return -1;
  let n = ipToInt(mask);
  let cidr = 0;
  while ((n & 0x80000000) !== 0) {
    cidr++;
    n = (n << 1) >>> 0;
  }
  return cidr;
}

export function cidrToMask(cidr: number): string {
  if (cidr <= 0) return '0.0.0.0';
  if (cidr >= 32) return '255.255.255.255';
  const mask = (~0 << (32 - cidr)) >>> 0;
  return intToIp(mask);
}

export function networkAddress(ip: string, mask: string): string {
  return intToIp((ipToInt(ip) & ipToInt(mask)) >>> 0);
}

export function broadcastAddress(ip: string, mask: string): string {
  const net = (ipToInt(ip) & ipToInt(mask)) >>> 0;
  const inv = (~ipToInt(mask)) >>> 0;
  return intToIp((net | inv) >>> 0);
}

export function ipInNetwork(ip: string, network: string, mask: string): boolean {
  if (!isValidIp(ip) || !isValidIp(network) || !isValidMask(mask)) return false;
  const m = ipToInt(mask);
  return ((ipToInt(ip) & m) >>> 0) === ((ipToInt(network) & m) >>> 0);
}

export function matchesWildcard(ip: string, target: string, wildcard = '0.0.0.0'): boolean {
  if (target === 'any') return true;
  if (!isValidIp(ip) || !isValidIp(target) || !isValidIp(wildcard)) return false;
  const careMask = (~ipToInt(wildcard)) >>> 0;
  return ((ipToInt(ip) & careMask) >>> 0) === ((ipToInt(target) & careMask) >>> 0);
}

export function wildcardToMask(wildcard: string): string {
  if (!isValidIp(wildcard)) return '255.255.255.255';
  return intToIp((~ipToInt(wildcard)) >>> 0);
}

export function compareIps(a: string, b: string): number {
  return ipToInt(a) - ipToInt(b);
}
