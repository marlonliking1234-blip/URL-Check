import { createRouterFromEnv, type RouterPlugin } from '@agentcash/router';

// Payee stays on the operator wallet. Payments settle on Base via x402.
export const OPERATOR_PAYEE_ADDRESS =
  '0x1fdc68e8ba4e1dc3c573bb23bdb2dea923847939';

// Public origin used as the 402 realm and OpenAPI server URL.
const PRODUCTION_ORIGIN = 'https://url-check-beta.vercel.app';

function resolveOrigin() {
  if (process.env.BASE_URL) return process.env.BASE_URL.replace(/\/+$/, '');
  if (process.env.NODE_ENV === 'production') return PRODUCTION_ORIGIN;
  return 'http://localhost:3002';
}

process.env.BASE_URL = resolveOrigin();

const loggingPlugin: RouterPlugin = {
  onAlert(_ctx, alert) {
    if (process.env.NODE_ENV === 'development') return;
    (alert.level === 'error' ? console.error : console.warn)(
      `[router:${alert.route}] ${alert.message}`,
      alert.meta ?? '',
    );
  },
  onError(_ctx, error) {
    if (process.env.NODE_ENV === 'development') return;
    console.error(`[router] ${error.status} ${error.message} (settled=${error.settled})`);
  },
};

export const router = createRouterFromEnv({
  title: 'URL Reachability',
  description:
    'Pay-per-call URL reachability API on x402 Base. Powered by @agentcash/router.',
  guidance:
    'POST /api/url-check with { "url": "https://example.com" } for $0.01 USDC on Base per call. It checks whether the URL is reachable and returns { url, reachable, status, responseTimeMs, finalUrl, redirected }.',
  plugin: loggingPlugin,
  protocols: ['x402'],
});
