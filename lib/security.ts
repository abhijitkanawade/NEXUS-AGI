export type Msg = { role: 'user' | 'assistant'; content: string };

const hits = new Map<string, number[]>();

// Best effort only: each server instance keeps its own count.
export function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 10;
}

export function validMessages(x: unknown): x is Msg[] {
  return Array.isArray(x) && x.length > 0 && x.length <= 20 && x.every(
    (m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.length > 0 && m.content.length <= 4000
  );
}
