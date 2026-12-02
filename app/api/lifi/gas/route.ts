import { NextResponse } from "next/server";
import { findDestinationChain } from "@/lib/lifi/config";
import { lifiGet } from "@/lib/lifi/client";
import { getCurrentAppUser } from "@/lib/transactions/current-user";

export const dynamic = "force-dynamic";

type GasSuggestion = {
  available?: boolean;
  message?: string;
  recommended?: {
    symbol?: string;
    address?: string;
    decimals?: number;
    amount?: string;
    amountUSD?: string;
  };
  limit?: { amount?: string; symbol?: string };
};

/**
 * D5: LI.FI gas suggestion 프록시
 * GET /api/lifi/gas?chainId=8453&fromChain=1&fromToken=0x…
 */
export async function GET(request: Request) {
  try {
    const user = await getCurrentAppUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const chainId = Number(searchParams.get("chainId"));
    if (!Number.isFinite(chainId) || !findDestinationChain(chainId)) {
      return NextResponse.json({ error: "Unsupported chainId." }, { status: 400 });
    }

    const fromChainRaw = searchParams.get("fromChain");
    const fromChain = fromChainRaw ? Number(fromChainRaw) : undefined;
    const fromToken = searchParams.get("fromToken") ?? undefined;

    const gas = await lifiGet<GasSuggestion>(`/gas/suggestion/${chainId}`, {
      fromChain,
      fromToken,
    });

    return NextResponse.json({ ok: true, gas });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "LI.FI gas suggestion 실패";
    console.error("[lifi/gas]", cause);
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
