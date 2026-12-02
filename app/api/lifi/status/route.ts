import { NextResponse } from "next/server";
import { getLifiTransferStatus } from "@/lib/lifi/status";
import { getCurrentAppUser } from "@/lib/transactions/current-user";

export const dynamic = "force-dynamic";

/**
 * D3: LI.FI 크로스체인/스왑 상태 폴링 프록시
 * GET /api/lifi/status?txHash=0x…&fromChain=1&toChain=8453&bridge=stargate
 */
export async function GET(request: Request) {
  try {
    const user = await getCurrentAppUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const txHash = searchParams.get("txHash")?.trim() ?? "";
    if (!txHash) {
      return NextResponse.json({ error: "txHash가 필요합니다." }, { status: 400 });
    }

    const fromChainRaw = searchParams.get("fromChain");
    const toChainRaw = searchParams.get("toChain");
    const fromChain = fromChainRaw ? Number(fromChainRaw) : undefined;
    const toChain = toChainRaw ? Number(toChainRaw) : undefined;
    if (fromChainRaw && !Number.isFinite(fromChain)) {
      return NextResponse.json({ error: "fromChain이 올바르지 않습니다." }, { status: 400 });
    }
    if (toChainRaw && !Number.isFinite(toChain)) {
      return NextResponse.json({ error: "toChain이 올바르지 않습니다." }, { status: 400 });
    }

    const status = await getLifiTransferStatus({
      txHash,
      fromChain,
      toChain,
      bridge: searchParams.get("bridge") ?? undefined,
      fromAddress: searchParams.get("fromAddress") ?? undefined,
      transactionId: searchParams.get("transactionId") ?? undefined,
    });

    return NextResponse.json({ ok: true, status });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "LI.FI status 조회에 실패했습니다.";
    console.error("[lifi/status]", cause);
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
