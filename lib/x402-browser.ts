import { ExactEvmScheme, type ClientEvmSigner } from '@x402/evm';
import {
  decodePaymentResponseHeader,
  wrapFetchWithPayment,
  x402Client,
} from '@x402/fetch';
import {
  createWalletClient,
  custom,
  type Address,
  type WalletClient,
} from 'viem';
import { base } from 'viem/chains';

export const BASE_CHAIN_ID = 8453;
export const BASE_CHAIN_HEX = '0x2105';
export const PAYEE_ADDRESS = '0x1fdc68e8ba4e1dc3c573bb23bdb2dea923847939';

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (
    event: string,
    handler: (...args: unknown[]) => void,
  ) => void;
};

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

export type UrlCheckResult = {
  url: string;
  reachable: boolean;
  status: number | null;
  responseTimeMs: number;
  finalUrl: string | null;
  redirected: boolean;
  error?: string;
};

export type PaidCheckResponse = {
  result: UrlCheckResult;
  transactionHash: string | null;
};

function getEthereum() {
  if (typeof window === 'undefined' || !window.ethereum) {
    throw new Error('No wallet found. Install a Base-compatible wallet to pay.');
  }
  return window.ethereum;
}

async function ensureBaseNetwork(ethereum: EthereumProvider) {
  const current = (await ethereum.request({ method: 'eth_chainId' })) as string;
  if (current === BASE_CHAIN_HEX) return;

  try {
    await ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: BASE_CHAIN_HEX }],
    });
  } catch (error) {
    const code =
      typeof error === 'object' && error && 'code' in error
        ? Number((error as { code: number }).code)
        : 0;
    if (code !== 4902) throw error;
    await ethereum.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: BASE_CHAIN_HEX,
          chainName: 'Base',
          nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
          rpcUrls: ['https://mainnet.base.org'],
          blockExplorerUrls: ['https://basescan.org'],
        },
      ],
    });
  }
}

function createBrowserSigner(
  address: Address,
  walletClient: WalletClient,
): ClientEvmSigner {
  return {
    address,
    async signTypedData(message) {
      return walletClient.signTypedData({
        account: address,
        domain: message.domain,
        types: message.types,
        primaryType: message.primaryType,
        message: message.message,
      } as never);
    },
  };
}

export async function connectMetaMaskOnBase(): Promise<Address> {
  const ethereum = getEthereum();
  const accounts = (await ethereum.request({
    method: 'eth_requestAccounts',
  })) as string[];
  const address = accounts[0] as Address | undefined;
  if (!address) throw new Error('No wallet account was returned.');
  await ensureBaseNetwork(ethereum);
  return address;
}

export async function payForUrlCheck(
  address: Address,
  url: string,
): Promise<PaidCheckResponse> {
  const ethereum = getEthereum();
  await ensureBaseNetwork(ethereum);

  const walletClient = createWalletClient({
    account: address,
    chain: base,
    transport: custom(ethereum),
  });

  const client = new x402Client();
  client.register(
    'eip155:8453',
    new ExactEvmScheme(createBrowserSigner(address, walletClient)),
  );

  const fetchWithPayment = wrapFetchWithPayment(fetch, client);
  const response = await fetchWithPayment('/api/url-check', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url }),
  });

  const payload = (await response.json()) as UrlCheckResult & {
    error?: string;
    success?: boolean;
  };

  if (!response.ok) {
    throw new Error(payload.error || `Check failed with HTTP ${response.status}`);
  }

  const paymentHeader =
    response.headers.get('payment-response') ??
    response.headers.get('PAYMENT-RESPONSE');
  let transactionHash: string | null = null;
  if (paymentHeader) {
    try {
      transactionHash = decodePaymentResponseHeader(paymentHeader).transaction || null;
    } catch {
      transactionHash = null;
    }
  }

  return { result: payload, transactionHash };
}
