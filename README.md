# URL Reachability

Pay-per-call URL reachability API on x402 Base, powered by `@agentcash/router`.

`POST /api/url-check` with `{ "url": "https://example.com" }` costs $0.01 USDC on Base. It returns whether the URL is reachable, the HTTP status, response time, and the final URL after redirects.

Payments go to `0x1fdc68e8ba4e1dc3c573bb23bdb2dea923847939`. Base settlement needs `CDP_API_KEY_ID` and `CDP_API_KEY_SECRET`.
