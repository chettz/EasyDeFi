"use server";

import {
  getMorphoVaultV2ApyHistory,
  type MorphoApyWindow,
} from "@/lib/morpho/vault-v2-apy";
import { MORPHO_BASE_CHAIN_ID, STEAKHOUSE_PRIME_USDC } from "@/lib/morpho/vault-v2";

export async function loadMorphoApyHistory(window: MorphoApyWindow) {
  return getMorphoVaultV2ApyHistory(STEAKHOUSE_PRIME_USDC, MORPHO_BASE_CHAIN_ID, window);
}
