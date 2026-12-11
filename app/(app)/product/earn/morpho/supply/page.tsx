import { getMorphoVaultV2Apy } from "@/lib/morpho/vault-v2-apy";
import { MORPHO_BASE_CHAIN_ID, STEAKHOUSE_PRIME_USDC } from "@/lib/morpho/vault-v2";
import { MorphoSupplyScreen } from "./supply-screen";

export const dynamic = "force-dynamic";

function formatReferenceTime(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")} ${value("hour")}:${value("minute")} 기준 · 상시 변동`;
}

export default async function MorphoSupplyPage() {
  let supplyApy = "조회 실패";
  try {
    supplyApy = await getMorphoVaultV2Apy(STEAKHOUSE_PRIME_USDC, MORPHO_BASE_CHAIN_ID);
  } catch (cause) {
    console.error(cause);
  }

  return <MorphoSupplyScreen supplyApy={supplyApy} referenceTime={formatReferenceTime(new Date())} />;
}
