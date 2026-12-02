/**
 * LI.FI transfer status (D3) — li.quest GET /v1/status
 */

import { lifiGet } from "./client";

export type LifiStatusMessage = "NOT_FOUND" | "INVALID" | "PENDING" | "DONE" | "FAILED";

export type LifiStatusQuery = {
  txHash: string;
  fromChain?: number;
  toChain?: number;
  bridge?: string;
  fromAddress?: string;
  transactionId?: string;
};

export type LifiStatusResult = {
  status: LifiStatusMessage;
  substatus?: string;
  substatusMessage?: string;
  tool?: string;
  transactionId?: string;
  fromAddress?: string;
  toAddress?: string;
  lifiExplorerLink?: string;
  bridgeExplorerLink?: string;
  sending?: {
    txHash?: string;
    chainId?: number;
    txLink?: string;
    amount?: string;
    token?: { symbol?: string; address?: string; decimals?: number; chainId?: number };
  };
  receiving?: {
    txHash?: string;
    chainId?: number;
    txLink?: string;
    amount?: string;
    token?: { symbol?: string; address?: string; decimals?: number; chainId?: number };
  };
};

export async function getLifiTransferStatus(query: LifiStatusQuery): Promise<LifiStatusResult> {
  if (!query.txHash?.match(/^0x[0-9a-fA-F]{64}$/) && !query.txHash?.match(/^[0-9a-fA-F]{64}$/)) {
    // Solana 등 non-0x 해시도 허용하되 최소 길이 체크
    if (!query.txHash || query.txHash.length < 16) {
      throw new Error("txHash가 필요합니다.");
    }
  }

  return lifiGet<LifiStatusResult>("/status", {
    txHash: query.txHash,
    fromChain: query.fromChain,
    toChain: query.toChain,
    bridge: query.bridge,
    fromAddress: query.fromAddress,
    transactionId: query.transactionId,
  });
}

export function mapLifiStatusToActivityStatus(
  status: LifiStatusMessage,
): "PENDING" | "CONFIRMED" | "FAILED" {
  if (status === "DONE") return "CONFIRMED";
  if (status === "FAILED" || status === "INVALID") return "FAILED";
  return "PENDING";
}
