# URL Reachability

Pay-per-call URL reachability API on x402 and MPP, powered by `@agentcash/router`.

`POST /api/url-check` with `{ "url": "https://example.com" }` costs $0.01 on Base. It returns whether the URL is reachable, the HTTP status, response time, and the final URL after redirects.

Payments go to `0x1fdc68e8ba4e1dc3c573bb23bdb2dea923847939`. If `MPP_OPERATOR_KEY` is set, it must be the private key for that same wallet.
