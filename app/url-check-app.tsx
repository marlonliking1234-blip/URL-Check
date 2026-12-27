'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import type { Address } from 'viem';
import {
  connectMetaMaskOnBase,
  payForUrlCheck,
  type UrlCheckResult,
} from '@/lib/x402-browser';

function shorten(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export default function UrlCheckApp() {
  const [url, setUrl] = useState('https://example.com');
  const [wallet, setWallet] = useState<Address | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<UrlCheckResult | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const canCheck = useMemo(() => url.trim().length > 0 && !checking, [url, checking]);

  useEffect(() => {
    const saved = window.localStorage.getItem('url-check-theme');
    const nextTheme = saved === 'light' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  }, []);

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem('url-check-theme', nextTheme);
  }

  async function handleConnect() {
    setConnecting(true);
    setError('');
    try {
      const address = await connectMetaMaskOnBase();
      setWallet(address);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not connect your wallet.');
    } finally {
      setConnecting(false);
    }
  }

  async function handleCheck(event: FormEvent) {
    event.preventDefault();
    setError('');
    setResult(null);
    setTxHash(null);

    try {
      let address = wallet;
      if (!address) {
        setConnecting(true);
        address = await connectMetaMaskOnBase();
        setWallet(address);
        setConnecting(false);
      }

      setChecking(true);
      const paid = await payForUrlCheck(address, url.trim());
      setResult(paid.result);
      setTxHash(paid.transactionHash);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The check could not be completed.');
    } finally {
      setConnecting(false);
      setChecking(false);
    }
  }

  return (
    <div className="page">
      <header className="topbar">
        <a className="brand" href="#top">
          URL Check
        </a>
        <div className="topbar-actions">
          <button
            type="button"
            className="theme-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4" fill="currentColor" />
                <path
                  d="M12 3v2.2M12 18.8V21M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M3 12h2.2M18.8 12H21M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M15.2 3.2A8.8 8.8 0 1 0 20.8 14 7 7 0 0 1 15.2 3.2Z"
                  fill="currentColor"
                />
              </svg>
            )}
          </button>
          <button
            type="button"
            className="wallet-btn"
            onClick={handleConnect}
            disabled={connecting}
          >
            {wallet ? shorten(wallet) : connecting ? 'Connecting…' : 'Connect Web3 wallet on Base'}
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <p className="eyebrow">Pay-per-call on Base</p>
          <h1>See if a URL is actually reachable.</h1>
          <p className="lede">
            Send a URL and get back whether it responded, the HTTP status, how
            long it took, and the final address after redirects. Each check
            costs $0.01 USDC on Base.
          </p>
        </section>

        <section className="panel" aria-labelledby="demo-heading">
          <div className="panel-copy">
            <h2 id="demo-heading">Try a check</h2>
            <p>
              Connect your wallet on Base, paste a URL, and pay from the browser.
              The same x402 flow agents use on <code>POST /api/url-check</code>.
            </p>
          </div>

          <form className="demo" onSubmit={handleCheck}>
            <label htmlFor="url-input">URL to check</label>
            <div className="demo-row">
              <input
                id="url-input"
                type="url"
                inputMode="url"
                placeholder="https://example.com"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                required
              />
              <button type="submit" disabled={!canCheck}>
                {checking ? 'Checking…' : 'Pay $0.01 and check'}
              </button>
            </div>
            <p className="hint">
              {wallet
                ? `Wallet ${shorten(wallet)} is ready on Base.`
                : 'Connect your wallet first, or submit and the page will ask you to connect.'}
            </p>
          </form>

          {error ? <p className="error">{error}</p> : null}

          {result ? (
            <dl className="result">
              <div>
                <dt>Reachable</dt>
                <dd>{result.reachable ? 'Yes' : 'No'}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{result.status ?? '—'}</dd>
              </div>
              <div>
                <dt>Response time</dt>
                <dd>{result.responseTimeMs} ms</dd>
              </div>
              <div>
                <dt>Redirected</dt>
                <dd>{result.redirected ? 'Yes' : 'No'}</dd>
              </div>
              <div className="wide">
                <dt>Final URL</dt>
                <dd>{result.finalUrl ?? '—'}</dd>
              </div>
              {result.error ? (
                <div className="wide">
                  <dt>Error</dt>
                  <dd>{result.error}</dd>
                </div>
              ) : null}
              {txHash ? (
                <div className="wide">
                  <dt>Transaction</dt>
                  <dd>
                    <a
                      href={`https://basescan.org/tx/${txHash}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {txHash}
                    </a>
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : null}

          <div className="sample" aria-labelledby="sample-heading">
            <p className="sample-label" id="sample-heading">
              Sample result
            </p>
            <p className="hint">
              Placeholder response for <code>https://example.com</code>. A live
              paid check replaces this with the real status, timing, and
              redirect path.
            </p>
            <dl className="result">
              <div>
                <dt>Status</dt>
                <dd>200</dd>
              </div>
              <div>
                <dt>Response time</dt>
                <dd>142 ms</dd>
              </div>
              <div>
                <dt>Reachable</dt>
                <dd>Yes</dd>
              </div>
              <div>
                <dt>Redirected</dt>
                <dd>No</dd>
              </div>
              <div className="wide">
                <dt>Redirect chain</dt>
                <dd>https://example.com</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="grid">
          <article>
            <h2>What you get</h2>
            <ul>
              <li>Reachable or not, from a live request</li>
              <li>HTTP status and response time in milliseconds</li>
              <li>Final URL and whether the request redirected</li>
            </ul>
          </article>
          <article>
            <h2>Pricing</h2>
            <p className="price">$0.01</p>
            <p>USDC on Base, per check. No subscription and no prepaid bundle.</p>
          </article>
          <article>
            <h2>For agents</h2>
            <p>
              Call <code>POST /api/url-check</code> with{' '}
              <code>{'{ "url": "https://example.com" }'}</code>. Discovery lives
              at <a href="/openapi.json">/openapi.json</a> and{' '}
              <a href="/llms.txt">/llms.txt</a>.
            </p>
          </article>
        </section>

        <section className="faq" aria-labelledby="faq-heading">
          <h2 id="faq-heading">FAQ</h2>
          <details open>
            <summary>How much does a check cost?</summary>
            <p>
              Each URL check costs $0.01 USDC. There is no subscription and no
              prepaid bundle.
            </p>
          </details>
          <details>
            <summary>Which network do I need?</summary>
            <p>
              Payments settle on Base. Connect your wallet, switch to Base, and
              keep a little USDC in that wallet before you run a check.
            </p>
          </details>
        </section>
      </main>

      <footer className="footer">
        <p>
          Support:{' '}
          <a href="mailto:support@url-check.example">support@url-check.example</a>
        </p>
        <p>
          AgentCash:{' '}
          <a href="https://agentcash.dev" target="_blank" rel="noreferrer">
            agentcash.dev
          </a>
        </p>
      </footer>
    </div>
  );
}
