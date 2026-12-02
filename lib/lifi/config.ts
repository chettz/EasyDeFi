/**
 * LI.FI 연동 설정 (ADR 0006)
 * allowlist: EasyDeFi가 다루는 체인·토큰 (EVM + Solana). 기본 추천은 Base USDC.
 */

import { getTokenContract } from "@/lib/deposit/token-contracts";

/** LI.FI chain ids */
export const LIFI_CHAIN = {
  ethereum: 1,
  sepolia: 11155111,
  base: 8453,
  baseSepolia: 84532,
  kaia: 8217,
  arc: 5042,
  arcTestnet: 5042002,
  /** LI.FI SVM Solana mainnet */
  solana: 1151111081099710,
} as const;

export type LifiChainKey = keyof typeof LIFI_CHAIN;

const ZERO = "0x0000000000000000000000000000000000000000";
/** LI.FI Solana native SOL mint */
const SOL_NATIVE = "11111111111111111111111111111111";
/**
 * LI.FI Kaia USDT — 입금용 TOKEN_CONTRACTS(카이아) 주소와 다름.
 * Widget/라우트는 LI.FI 토큰 목록 주소(`0x9025…`)를 써야 목록에 뜬다.
 */
export const LIFI_KAIA_USDT = {
  symbol: "USDT" as const,
  address: "0x9025095263d1E548dc890A7589A4C78038aC40ab",
  decimals: 6,
  name: "USDT",
};

function eth() {
  return { symbol: "ETH" as const, address: ZERO, decimals: 18 };
}

function kaiaNative() {
  return { symbol: "KAIA" as const, address: ZERO, decimals: 18 };
}

function sol() {
  return { symbol: "SOL" as const, address: SOL_NATIVE, decimals: 9 };
}

function usdc(network: Parameters<typeof getTokenContract>[1]) {
  const token = getTokenContract("USDC", network)!;
  return { symbol: "USDC" as const, address: token.address, decimals: token.decimals };
}

function usdt(network: Parameters<typeof getTokenContract>[1]) {
  const token = getTokenContract("USDT", network)!;
  return { symbol: "USDT" as const, address: token.address, decimals: token.decimals };
}

export function isLifiKaiaChainId(chainId: number) {
  return chainId === LIFI_CHAIN.kaia;
}

function sameAddress(a: string, b: string) {
  if (a.startsWith("0x") && b.startsWith("0x")) return a.toLowerCase() === b.toLowerCase();
  return a === b;
}

/**
 * 출발 allowlist — EasyDeFi 입출금 지원 네트워크 위주.
 * (Kairos는 LI.FI ChainId에 없어 제외)
 */
export const LIFI_SOURCE_ALLOWLIST = [
  {
    key: "ethereum",
    label: "Ethereum",
    chainId: LIFI_CHAIN.ethereum,
    tokens: [usdc("이더리움"), usdt("이더리움"), eth()],
  },
  {
    key: "base",
    label: "Base",
    chainId: LIFI_CHAIN.base,
    tokens: [usdc("base"), eth()],
  },
  {
    key: "kaia",
    label: "Kaia",
    chainId: LIFI_CHAIN.kaia,
    tokens: [LIFI_KAIA_USDT, kaiaNative()],
  },
  {
    key: "arc",
    label: "Arc",
    chainId: LIFI_CHAIN.arc,
    tokens: [usdc("아크")],
  },
  {
    key: "solana",
    label: "Solana",
    chainId: LIFI_CHAIN.solana,
    tokens: [usdc("솔라나"), sol()],
  },
  {
    key: "sepolia",
    label: "Sepolia",
    chainId: LIFI_CHAIN.sepolia,
    tokens: [usdc("sepolia"), eth()],
  },
  {
    key: "baseSepolia",
    label: "Base Sepolia",
    chainId: LIFI_CHAIN.baseSepolia,
    tokens: [usdc("baseSepolia"), eth()],
  },
  {
    key: "arcTestnet",
    label: "Arc Testnet",
    chainId: LIFI_CHAIN.arcTestnet,
    tokens: [usdc("arcTestnet")],
  },
] as const;

/**
 * 도착 allowlist — 동일 범위. 기본 추천(예치 유입)은 Base USDC.
 */
export const LIFI_DESTINATION_ALLOWLIST = [
  {
    key: "base",
    label: "Base",
    chainId: LIFI_CHAIN.base,
    recommended: true as const,
    tokens: [usdc("base"), eth()],
  },
  {
    key: "ethereum",
    label: "Ethereum",
    chainId: LIFI_CHAIN.ethereum,
    recommended: false as const,
    tokens: [usdc("이더리움"), usdt("이더리움"), eth()],
  },
  {
    key: "kaia",
    label: "Kaia",
    chainId: LIFI_CHAIN.kaia,
    recommended: false as const,
    tokens: [LIFI_KAIA_USDT, kaiaNative()],
  },
  {
    key: "arc",
    label: "Arc",
    chainId: LIFI_CHAIN.arc,
    recommended: false as const,
    tokens: [usdc("아크")],
  },
  {
    key: "solana",
    label: "Solana",
    chainId: LIFI_CHAIN.solana,
    recommended: false as const,
    tokens: [usdc("솔라나"), sol()],
  },
  {
    key: "baseSepolia",
    label: "Base Sepolia",
    chainId: LIFI_CHAIN.baseSepolia,
    recommended: false as const,
    tokens: [usdc("baseSepolia"), eth()],
  },
  {
    key: "sepolia",
    label: "Sepolia",
    chainId: LIFI_CHAIN.sepolia,
    recommended: false as const,
    tokens: [usdc("sepolia"), eth()],
  },
  {
    key: "arcTestnet",
    label: "Arc Testnet",
    chainId: LIFI_CHAIN.arcTestnet,
    recommended: false as const,
    tokens: [usdc("arcTestnet")],
  },
] as const;

export type LifiSourceChain = (typeof LIFI_SOURCE_ALLOWLIST)[number];
export type LifiSourceToken = LifiSourceChain["tokens"][number];
export type LifiDestinationChain = (typeof LIFI_DESTINATION_ALLOWLIST)[number];
export type LifiDestinationToken = LifiDestinationChain["tokens"][number];

/** 예치 유입용 기본 도착지 (추천) */
export const LIFI_DEFAULT_DESTINATION = {
  chainKey: "base" as const,
  chainId: LIFI_CHAIN.base,
  tokenSymbol: "USDC" as const,
  tokenAddress: getTokenContract("USDC", "base")!.address,
  decimals: 6,
};

/** @deprecated D5부터는 LIFI_DEFAULT_DESTINATION 사용. 호환용 별칭 */
export const LIFI_FIXED_DESTINATION = LIFI_DEFAULT_DESTINATION;

export const LIFI_MIN_DESTINATION_HINTS: Record<
  string,
  { amountRaw: string; decimals: number; label: string }
> = {
  USDC: { amountRaw: "1000000", decimals: 6, label: "약 $1 이상 권장" },
  USDT: { amountRaw: "1000000", decimals: 6, label: "약 $1 이상 권장" },
  ETH: { amountRaw: "100000000000000", decimals: 18, label: "약 0.0001 ETH 이상 권장" },
  KAIA: { amountRaw: "100000000000000000", decimals: 18, label: "약 0.1 KAIA 이상 권장" },
  SOL: { amountRaw: "1000000", decimals: 9, label: "약 0.001 SOL 이상 권장" },
};

export const LIFI_GAS_GUIDANCE = {
  source:
    "바꾸기는 기본적으로 EasyDeFi 스마트지갑(Kernel)에서 나갑니다. Kaia 출발·도착은 Privy embedded EOA 주소를 씁니다. 가스는 가능하면 USDC Paymaster(Pimlico)로 냅니다.",
  destination:
    "도착 체인·토큰에 따라 브릿지 수수료가 달라집니다. 견적 카드의 가스·수수료를 확인하세요.",
  paymasterNote:
    "EVM(Eth/Base) 출발은 Paymaster용 USDC가 필요할 수 있습니다. Kaia는 EOA·네이티브 가스, Arc·Solana는 라우트·지갑에 따라 제한될 수 있습니다.",
} as const;

export function getLifiIntegrator() {
  return process.env.LIFI_INTEGRATOR?.trim() || process.env.NEXT_PUBLIC_LIFI_INTEGRATOR?.trim() || "EasyDeFi";
}

export function getLifiApiKey() {
  return process.env.LIFI_API_KEY?.trim() || process.env.NEXT_PUBLIC_LIFI_API_KEY?.trim() || "";
}

export function isLifiSolanaChainId(chainId: number) {
  return chainId === LIFI_CHAIN.solana;
}

export function findSourceChain(chainId: number) {
  return LIFI_SOURCE_ALLOWLIST.find((chain) => chain.chainId === chainId) ?? null;
}

export function findDestinationChain(chainId: number) {
  return LIFI_DESTINATION_ALLOWLIST.find((chain) => chain.chainId === chainId) ?? null;
}

export function findSourceToken(chainId: number, tokenAddress: string) {
  const chain = findSourceChain(chainId);
  if (!chain) return null;
  return chain.tokens.find((token) => sameAddress(token.address, tokenAddress)) ?? null;
}

export function findDestinationToken(chainId: number, tokenAddress: string) {
  const chain = findDestinationChain(chainId);
  if (!chain) return null;
  return chain.tokens.find((token) => sameAddress(token.address, tokenAddress)) ?? null;
}

export function isAllowedSource(chainId: number, tokenAddress: string) {
  return Boolean(findSourceToken(chainId, tokenAddress));
}

export function isAllowedDestination(chainId: number, tokenAddress: string) {
  return Boolean(findDestinationToken(chainId, tokenAddress));
}

export function assertAllowedSource(chainId: number, tokenAddress: string) {
  if (!isAllowedSource(chainId, tokenAddress)) {
    throw new Error(`LI.FI allowlist에 없는 출발 자산입니다: chain ${chainId} token ${tokenAddress}`);
  }
}

export function assertAllowedDestination(chainId: number, tokenAddress: string) {
  if (!isAllowedDestination(chainId, tokenAddress)) {
    throw new Error(`LI.FI allowlist에 없는 도착 자산입니다: chain ${chainId} token ${tokenAddress}`);
  }
}

export function listDestinationTokenRefs() {
  return LIFI_DESTINATION_ALLOWLIST.flatMap((chain) =>
    chain.tokens.map((token) => ({
      chainId: chain.chainId,
      address: token.address,
      symbol: token.symbol,
      decimals: token.decimals,
    })),
  );
}

export function listSourceTokenRefs() {
  return LIFI_SOURCE_ALLOWLIST.flatMap((chain) =>
    chain.tokens.map((token) => ({
      chainId: chain.chainId,
      address: token.address,
      symbol: token.symbol,
      decimals: token.decimals,
    })),
  );
}

export function minHintForSymbol(symbol: string) {
  return LIFI_MIN_DESTINATION_HINTS[symbol] ?? null;
}

export function isDefaultBaseUsdc(chainId: number, tokenAddress: string) {
  return (
    chainId === LIFI_DEFAULT_DESTINATION.chainId &&
    sameAddress(tokenAddress, LIFI_DEFAULT_DESTINATION.tokenAddress)
  );
}
