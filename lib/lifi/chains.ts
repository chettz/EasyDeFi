/**
 * LI.FI chainId ↔ EasyDeFi activities.network / chain_namespace
 */

import {
  LIFI_CHAIN,
  LIFI_DESTINATION_ALLOWLIST,
  LIFI_SOURCE_ALLOWLIST,
  findDestinationChain,
  findSourceChain,
  isLifiSolanaChainId,
} from "./config";

const CHAIN_ID_TO_NETWORK: Record<number, string> = {
  [LIFI_CHAIN.ethereum]: "이더리움",
  [LIFI_CHAIN.sepolia]: "sepolia",
  [LIFI_CHAIN.base]: "base",
  [LIFI_CHAIN.baseSepolia]: "baseSepolia",
  [LIFI_CHAIN.kaia]: "카이아",
  [LIFI_CHAIN.arc]: "아크",
  [LIFI_CHAIN.arcTestnet]: "arcTestnet",
  [LIFI_CHAIN.solana]: "솔라나",
};

export function lifiChainIdToNetwork(chainId: number): string | null {
  if (CHAIN_ID_TO_NETWORK[chainId]) return CHAIN_ID_TO_NETWORK[chainId];
  return findSourceChain(chainId)?.key ?? findDestinationChain(chainId)?.key ?? null;
}

export function lifiChainNamespace(chainId: number): string {
  if (isLifiSolanaChainId(chainId)) return "solana:mainnet";
  return `eip155:${chainId}`;
}

export function isKnownLifiChainId(chainId: number) {
  return Boolean(
    CHAIN_ID_TO_NETWORK[chainId] ||
      LIFI_SOURCE_ALLOWLIST.some((chain) => chain.chainId === chainId) ||
      LIFI_DESTINATION_ALLOWLIST.some((chain) => chain.chainId === chainId),
  );
}
