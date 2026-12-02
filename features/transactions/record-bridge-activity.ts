import { recordOrQueueActivity } from "@/features/transactions/pending-activities";

export type BridgeActivityInput = {
  txHash: string;
  routeId?: string;
  fromChainId: number;
  toChainId: number;
  fromTokenSymbol?: string;
  fromTokenAddress?: string;
  fromTokenDecimals?: number;
  fromAmount?: string;
  toTokenSymbol?: string;
  toTokenAddress?: string;
  toAmount?: string;
  fromAddress?: string;
  toAddress?: string;
  tool?: string;
  transactionId?: string;
  lifiStatus?: string;
};

export async function recordBridgeActivity(
  input: BridgeActivityInput,
  getAccessToken: () => Promise<string | null>,
) {
  return recordOrQueueActivity(
    {
      id: `lifi:bridge:${input.txHash.toLowerCase()}`,
      kind: "bridge",
      ...input,
    },
    getAccessToken,
  );
}
