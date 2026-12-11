import type { Hash } from "viem";
import { recordOrQueueActivity } from "@/features/transactions/pending-activities";

export async function recordMorphoActivity(
  type: "SUPPLY" | "REDEEM",
  txHash: Hash,
  getAccessToken: () => Promise<string | null>,
) {
  return recordOrQueueActivity(
    {
      id: `morpho:${type}:${txHash.toLowerCase()}`,
      kind: "morpho",
      type,
      txHash,
    },
    getAccessToken,
  );
}
