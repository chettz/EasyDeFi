/**
 * LI.FI 견적 (D5) — 도착 allowlist 내 선택. 기본 Base USDC.
 */

import {
  LIFI_DEFAULT_DESTINATION,
  assertAllowedDestination,
  assertAllowedSource,
  findDestinationChain,
  findDestinationToken,
  findSourceChain,
  findSourceToken,
} from "./config";
import { lifiGet, lifiPost } from "./client";

export type LifiQuoteRequest = {
  fromChainId: number;
  fromTokenAddress: string;
  fromAmount: string; // atomic units
  toChainId?: number;
  toTokenAddress?: string;
  fromAddress?: string;
  toAddress?: string;
  slippage?: number;
};

export type LifiQuoteSummary = {
  tool: string;
  fromAmount: string;
  toAmount: string;
  toAmountMin: string;
  fromChainId: number;
  toChainId: number;
  fromToken: string;
  toToken: string;
  estimatedSeconds?: number;
  gasCostUSD?: string;
  feeCostUSD?: string;
};

type LifiTokenRef = { address?: string; symbol?: string; chainId?: number };
type LifiAction = {
  fromChainId?: number;
  toChainId?: number;
  fromToken?: LifiTokenRef;
  toToken?: LifiTokenRef;
  fromAmount?: string;
  toAmount?: string;
  toAmountMin?: string;
};
type LifiEstimate = {
  toAmount?: string;
  toAmountMin?: string;
  executionDuration?: number;
  gasCosts?: { amountUSD?: string }[];
  feeCosts?: { amountUSD?: string; included?: boolean }[];
};
type LifiQuoteResponse = {
  tool?: string;
  action?: LifiAction;
  estimate?: LifiEstimate;
};
type LifiRoutesResponse = {
  routes?: Array<{
    steps?: Array<{ tool?: string }>;
    fromAmount?: string;
    toAmount?: string;
    toAmountMin?: string;
    fromChainId?: number;
    toChainId?: number;
    fromToken?: LifiTokenRef;
    toToken?: LifiTokenRef;
    estimate?: LifiEstimate;
  }>;
};

function sumUsd(parts?: { amountUSD?: string; included?: boolean }[]) {
  if (!parts?.length) return undefined;
  let total = 0;
  let any = false;
  for (const part of parts) {
    if (part.included === false) continue;
    const value = Number(part.amountUSD);
    if (!Number.isFinite(value)) continue;
    total += value;
    any = true;
  }
  return any ? total.toFixed(4) : undefined;
}

function resolveDestination(input: LifiQuoteRequest) {
  const toChainId = input.toChainId ?? LIFI_DEFAULT_DESTINATION.chainId;
  const toTokenAddress = input.toTokenAddress ?? LIFI_DEFAULT_DESTINATION.tokenAddress;
  assertAllowedDestination(toChainId, toTokenAddress);
  return { toChainId, toTokenAddress };
}

function summarizeQuote(quote: LifiQuoteResponse, fallbackToChainId: number): LifiQuoteSummary {
  const action = quote.action ?? {};
  const estimate = quote.estimate ?? {};
  return {
    tool: quote.tool ?? "unknown",
    fromAmount: action.fromAmount ?? "",
    toAmount: estimate.toAmount ?? action.toAmount ?? "",
    toAmountMin: estimate.toAmountMin ?? action.toAmountMin ?? "",
    fromChainId: action.fromChainId ?? 0,
    toChainId: action.toChainId ?? fallbackToChainId,
    fromToken: action.fromToken?.symbol ?? action.fromToken?.address ?? "",
    toToken: action.toToken?.symbol ?? action.toToken?.address ?? "",
    estimatedSeconds: estimate.executionDuration,
    gasCostUSD: sumUsd(estimate.gasCosts),
    feeCostUSD: sumUsd(estimate.feeCosts),
  };
}

/** 단일 최적 견적 */
export async function getLifiQuote(input: LifiQuoteRequest) {
  assertAllowedSource(input.fromChainId, input.fromTokenAddress);
  const { toChainId, toTokenAddress } = resolveDestination(input);

  if (
    input.fromChainId === toChainId &&
    input.fromTokenAddress.toLowerCase() === toTokenAddress.toLowerCase()
  ) {
    throw new Error("출발과 도착 자산이 같습니다.");
  }

  const toAddress = input.toAddress ?? input.fromAddress;
  const quote = await lifiGet<LifiQuoteResponse>("/quote", {
    fromChain: input.fromChainId,
    toChain: toChainId,
    fromToken: input.fromTokenAddress,
    toToken: toTokenAddress,
    fromAmount: input.fromAmount,
    fromAddress: input.fromAddress,
    toAddress,
    slippage: input.slippage ?? 0.005,
  });

  return {
    destination: {
      chain: findDestinationChain(toChainId)?.label ?? String(toChainId),
      token: findDestinationToken(toChainId, toTokenAddress)?.symbol ?? toTokenAddress,
      chainId: toChainId,
      tokenAddress: toTokenAddress,
    },
    source: {
      chain: findSourceChain(input.fromChainId)?.label ?? String(input.fromChainId),
      token: findSourceToken(input.fromChainId, input.fromTokenAddress)?.symbol ?? input.fromTokenAddress,
    },
    summary: summarizeQuote(quote, toChainId),
    raw: quote,
  };
}

/** @deprecated D5 — getLifiQuote 사용 */
export async function getLifiQuoteToBaseUsdc(input: LifiQuoteRequest) {
  return getLifiQuote({
    ...input,
    toChainId: LIFI_DEFAULT_DESTINATION.chainId,
    toTokenAddress: LIFI_DEFAULT_DESTINATION.tokenAddress,
  });
}

/** 여러 경로 후보 */
export async function getLifiRoutes(input: LifiQuoteRequest) {
  assertAllowedSource(input.fromChainId, input.fromTokenAddress);
  const { toChainId, toTokenAddress } = resolveDestination(input);
  const toAddress = input.toAddress ?? input.fromAddress;

  const body = await lifiPost<LifiRoutesResponse>("/advanced/routes", {
    fromChainId: input.fromChainId,
    toChainId,
    fromTokenAddress: input.fromTokenAddress,
    toTokenAddress,
    fromAmount: input.fromAmount,
    fromAddress: input.fromAddress,
    toAddress,
    options: {
      slippage: input.slippage ?? 0.005,
      allowSwitchChain: true,
    },
  });

  const routes = (body.routes ?? []).map((route) => ({
    tool: route.steps?.[0]?.tool ?? "route",
    fromAmount: route.fromAmount ?? input.fromAmount,
    toAmount: route.toAmount ?? route.estimate?.toAmount ?? "",
    toAmountMin: route.toAmountMin ?? route.estimate?.toAmountMin ?? "",
    estimatedSeconds: route.estimate?.executionDuration,
    gasCostUSD: sumUsd(route.estimate?.gasCosts),
    feeCostUSD: sumUsd(route.estimate?.feeCosts),
  }));

  return {
    destination: {
      chainId: toChainId,
      tokenAddress: toTokenAddress,
      chain: findDestinationChain(toChainId)?.label ?? String(toChainId),
      token: findDestinationToken(toChainId, toTokenAddress)?.symbol ?? toTokenAddress,
    },
    count: routes.length,
    routes,
  };
}

/** @deprecated D5 — getLifiRoutes 사용 */
export async function getLifiRoutesToBaseUsdc(input: LifiQuoteRequest) {
  return getLifiRoutes({
    ...input,
    toChainId: LIFI_DEFAULT_DESTINATION.chainId,
    toTokenAddress: LIFI_DEFAULT_DESTINATION.tokenAddress,
  });
}
