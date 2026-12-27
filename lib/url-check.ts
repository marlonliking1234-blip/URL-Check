import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

const MAX_REDIRECTS = 5;
const TIMEOUT_MS = 8000;

export type UrlCheckResult = {
  url: string;
  reachable: boolean;
  status: number | null;
  responseTimeMs: number;
  finalUrl: string | null;
  redirected: boolean;
  error?: string;
};

function isPrivateIp(ip: string): boolean {
  if (ip === '::1' || ip === '0.0.0.0') return true;
  if (ip.startsWith('127.') || ip.startsWith('10.') || ip.startsWith('192.168.')) {
    return true;
  }
  if (ip.startsWith('169.254.') || ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:')) {
    return true;
  }
  const parts = ip.split('.').map(Number);
  if (parts.length === 4 && parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) {
    return true;
  }
  return false;
}

async function assertPublicHttpUrl(raw: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw Object.assign(new Error('url must be a valid absolute URL'), { status: 400 });
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw Object.assign(new Error('url must use http or https'), { status: 400 });
  }
  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) {
    throw Object.assign(new Error('url host is not allowed'), { status: 400 });
  }
  const addresses = isIP(host)
    ? [host]
    : (await lookup(host, { all: true })).map((entry) => entry.address);
  if (addresses.some(isPrivateIp)) {
    throw Object.assign(new Error('url host is not allowed'), { status: 400 });
  }
  return parsed;
}

export async function checkUrlReachability(rawUrl: string): Promise<UrlCheckResult> {
  const started = Date.now();
  let current = await assertPublicHttpUrl(rawUrl);
  let redirected = false;
  let status: number | null = null;

  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      await assertPublicHttpUrl(current.toString());
      const response = await fetch(current, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { 'user-agent': 'url-reachability/0.0.1' },
      });
      status = response.status;
      const location = response.headers.get('location');
      if (status >= 300 && status < 400 && location) {
        redirected = true;
        current = new URL(location, current);
        continue;
      }
      return {
        url: rawUrl,
        reachable: status >= 200 && status < 400,
        status,
        responseTimeMs: Date.now() - started,
        finalUrl: current.toString(),
        redirected,
      };
    }
    return {
      url: rawUrl,
      reachable: false,
      status,
      responseTimeMs: Date.now() - started,
      finalUrl: current.toString(),
      redirected,
      error: 'too many redirects',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'request failed';
    return {
      url: rawUrl,
      reachable: false,
      status,
      responseTimeMs: Date.now() - started,
      finalUrl: current.toString(),
      redirected,
      error: message,
    };
  }
}
