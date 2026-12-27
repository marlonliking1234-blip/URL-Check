import { createHash } from 'node:crypto';
import { createRouterFromEnv, type RouterPlugin } from '@agentcash/router';

// Payee and MPP recipient must stay on the operator wallet.
// mppx channel-close asserts sender === payee.
export const OPERATOR_PAYEE_ADDRESS =
  '0x1fdc68e8ba4e1dc3c573bb23bdb2dea923847939';

if (process.env.MPP_OPERATOR_KEY || process.env.EVM_PAYEE_ADDRESS) {
  process.env.MPP_CURRENCY ??= '0x20c000000000000000000000b9537d11c60e8b50';
  process.env.MPP_SECRET_KEY ??= createHash('sha256')
    .update(
      `agentcash-template-mpp:${(process.env.MPP_OPERATOR_KEY ?? process.env.EVM_PAYEE_ADDRESS)!.toLowerCase()}`,
    )
    .digest('hex');
}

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
    'Pay-per-call URL reachability API on x402 and MPP. Powered by @agentcash/router.',
  guidance:
    'POST /api/url-check with { "url": "https://example.com" } for $0.01 per call. It checks whether the URL is reachable and returns { url, reachable, status, responseTimeMs, finalUrl, redirected }.',
  plugin: loggingPlugin,
});

export const mppSessionEnabled = !!process.env.MPP_OPERATOR_KEY;
