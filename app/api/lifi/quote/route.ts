import { NextResponse } from "next/server";
import {
  LIFI_DEFAULT_DESTINATION,
  LIFI_DESTINATION_ALLOWLIST,
  LIFI_GAS_GUIDANCE,
  LIFI_MIN_DESTINATION_HINTS,
  LIFI_SOURCE_ALLOWLIST,
  getLifiIntegrator,
} from "@/lib/lifi/config";
import { getLifiQuote, getLifiRoutes } from "@/lib/lifi/quote";

export const dynamic = "force-dynamic";

/**
 * D5: LI.FI 견적 — 도착 allowlist 선택 (기본 Base USDC)
 *
 * GET /api/lifi/quote?fromChainId=1&fromToken=0x…&fromAmount=1000000
 * optional: toChainId, toToken, fromAddress, toAddress, mode=routes|quote
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  if (searchParams.get("meta") === "1") {
    return NextResponse.json({
      phase: "D5",
      integrator: getLifiIntegrator(),
      defaultDestination: LIFI_DEFAULT_DESTINATION,
      sourceAllowlist: LIFI_SOURCE_ALLOWLIST,
      destinationAllowlist: LIFI_DESTINATION_ALLOWLIST,
      minHints: LIFI_MIN_DESTINATION_HINTS,
      gasGuidance: LIFI_GAS_GUIDANCE,
    });
  }

  const fromChainId = Number(searchParams.get("fromChainId"));
  const fromToken = searchParams.get("fromToken") ?? "";
  const fromAmount = searchParams.get("fromAmount") ?? "";
  const fromAddress = searchParams.get("fromAddress") ?? undefined;
  const toAddress = searchParams.get("toAddress") ?? undefined;
  const toChainRaw = searchParams.get("toChainId");
  const toToken = searchParams.get("toToken") ?? undefined;
  const toChainId = toChainRaw ? Number(toChainRaw) : undefined;
  const mode = searchParams.get("mode") === "routes" ? "routes" : "quote";

  if (!Number.isFinite(fromChainId) || !fromToken || !/^\d+$/.test(fromAmount)) {
    return NextResponse.json(
      {
        error: "fromChainId, fromToken, fromAmount(atomic)가 필요합니다.",
        example:
          "/api/lifi/quote?fromChainId=1&fromToken=0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48&fromAmount=1000000&toChainId=8453",
        meta: "/api/lifi/quote?meta=1",
      },
      { status: 400 },
    );
  }
  if (toChainRaw && !Number.isFinite(toChainId)) {
    return NextResponse.json({ error: "toChainId가 올바르지 않습니다." }, { status: 400 });
  }

  try {
    const input = {
      fromChainId,
      fromTokenAddress: fromToken,
      fromAmount,
      fromAddress,
      toAddress,
      toChainId,
      toTokenAddress: toToken,
    };
    const result = mode === "routes" ? await getLifiRoutes(input) : await getLifiQuote(input);
    return NextResponse.json({ ok: true, mode, ...result });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "LI.FI 견적에 실패했습니다.";
    console.error("[lifi/quote]", cause);
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
