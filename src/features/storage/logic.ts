import type { Usage } from '../../lib/usage';

export function formatBytes(bytes: number): string {
  const kb = Math.max(Math.round(bytes / 1000), bytes > 0 ? 1 : 0);
  if (kb < 1000) return `${kb} KB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

export function describeUsage({ kept, cache }: Usage): string {
  const total = formatBytes(kept + cache);
  return cache > 0 ? `${total} on this phone, ${formatBytes(cache)} of it cache` : `${total} on this phone, nothing to clear`;
}
