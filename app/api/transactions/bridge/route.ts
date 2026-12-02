import { NextResponse } from "next/server";
import { isKnownLifiChainId, lifiChainIdToNetwork, lifiChainNamespace } from "@/lib/lifi/chains";
import { LIFI_DEFAULT_DESTINATION } from "@/lib/lifi/config";
import { getLifiTransferStatus, mapLifiStatusToActivityStatus } from "@/lib/lifi/status";
import { supabaseAdmin } from "@/lib/supabase/server";
import { getCurrentAppUser } from "@/lib/transactions/current-user";

type BridgeBody = {
  txHash?: string;
  routeId?: string;
  fromChainId?: number;
  toChainId?: number;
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
  /** 클라이언트가 이미 아는 LI.FI status (없으면 서버가 조회) */
  lifiStatus?: string;
};

function isHexTxHash(value: string) {
  return /^0x[0-9a-fA-F]{64}$/.test(value);
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentAppUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = (await request.json()) as BridgeBody;
    const txHash = body.txHash?.trim() ?? "";
    if (!isHexTxHash(txHash)) {
      return NextResponse.json({ error: "Invalid transaction hash." }, { status: 400 });
    }

    const fromChainId = Number(body.fromChainId);
    const toChainId = Number(body.toChainId ?? LIFI_DEFAULT_DESTINATION.chainId);
    if (!Number.isFinite(fromChainId) || !isKnownLifiChainId(fromChainId)) {
      return NextResponse.json({ error: "Unsupported fromChainId." }, { status: 400 });
    }
    if (!Number.isFinite(toChainId) || !isKnownLifiChainId(toChainId)) {
      return NextResponse.json({ error: "Unsupported toChainId." }, { status: 400 });
    }

    const fromAmount = body.fromAmount && /^\d+$/.test(body.fromAmount) ? body.fromAmount : "0";
    const fromDecimals =
      typeof body.fromTokenDecimals === "number" &&
      body.fromTokenDecimals >= 0 &&
      body.fromTokenDecimals <= 30
        ? body.fromTokenDecimals
        : 18;
    const fromSymbol = (body.fromTokenSymbol || "TOKEN").slice(0, 32);
    const tool = body.tool?.trim() || undefined;

    let lifiStatus = body.lifiStatus as
      | "NOT_FOUND"
      | "INVALID"
      | "PENDING"
      | "DONE"
      | "FAILED"
      | undefined;
    let statusPayload: Awaited<ReturnType<typeof getLifiTransferStatus>> | null = null;

    try {
      statusPayload = await getLifiTransferStatus({
        txHash,
        fromChain: fromChainId,
        toChain: toChainId,
        bridge: tool && tool !== "custom" ? tool : undefined,
        fromAddress: body.fromAddress,
        transactionId: body.transactionId,
      });
      lifiStatus = statusPayload.status;
    } catch (cause) {
      console.warn("[transactions/bridge] LI.FI status lookup skipped", cause);
      if (!lifiStatus) lifiStatus = "PENDING";
    }

    const activityStatus = mapLifiStatusToActivityStatus(lifiStatus ?? "PENDING");
    const network = lifiChainIdToNetwork(fromChainId) ?? "base";
    const chainNamespace = lifiChainNamespace(fromChainId);
    const idempotencyKey = `lifi:bridge:${txHash.toLowerCase()}`;

    const { data: wallet } = await supabaseAdmin
      .from("wallet_addresses")
      .select("id, address")
      .eq("user_id", user.id)
      .eq("chain_namespace", lifiChainNamespace(toChainId))
      .maybeSingle();

    const receiving =
      statusPayload?.receiving && "amount" in statusPayload.receiving
        ? statusPayload.receiving
        : null;
    const toAmount =
      receiving?.amount && /^\d+$/.test(receiving.amount)
        ? receiving.amount
        : body.toAmount && /^\d+$/.test(body.toAmount)
          ? body.toAmount
          : null;

    const metadata = {
      provider: "lifi",
      routeId: body.routeId ?? null,
      tool: tool ?? statusPayload?.tool ?? null,
      transactionId: body.transactionId ?? statusPayload?.transactionId ?? null,
      lifiStatus: lifiStatus ?? null,
      substatus: statusPayload?.substatus ?? null,
      substatusMessage: statusPayload?.substatusMessage ?? null,
      fromChainId,
      toChainId,
      fromTokenAddress: body.fromTokenAddress ?? null,
      toTokenSymbol: body.toTokenSymbol ?? LIFI_DEFAULT_DESTINATION.tokenSymbol,
      toTokenAddress: body.toTokenAddress ?? LIFI_DEFAULT_DESTINATION.tokenAddress,
      toAmount,
      lifiExplorerLink: statusPayload?.lifiExplorerLink ?? null,
      bridgeExplorerLink: statusPayload?.bridgeExplorerLink ?? null,
      sendingTxLink: statusPayload?.sending?.txLink ?? null,
      receivingTxHash: receiving && "txHash" in receiving ? receiving.txHash ?? null : null,
      receivingTxLink: receiving && "txLink" in receiving ? receiving.txLink ?? null : null,
    };

    const now = new Date().toISOString();
    const { data: existing, error: existingError } = await supabaseAdmin
      .from("activities")
      .select("id, status, occurred_at")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();
    if (existingError) throw existingError;

    const row = {
      user_id: user.id,
      wallet_address_id: wallet?.id ?? null,
      type: "BRIDGE" as const,
      status: activityStatus,
      idempotency_key: idempotencyKey,
      network,
      chain_namespace: chainNamespace,
      token_symbol: fromSymbol,
      token_address: body.fromTokenAddress ?? null,
      amount_raw: fromAmount,
      token_decimals: fromDecimals,
      sender_address: body.fromAddress ?? statusPayload?.fromAddress ?? null,
      recipient_address: body.toAddress ?? statusPayload?.toAddress ?? wallet?.address ?? null,
      primary_tx_hash: txHash,
      confirmed_at: activityStatus === "CONFIRMED" ? now : null,
      failure_reason:
        activityStatus === "FAILED"
          ? statusPayload?.substatusMessage || statusPayload?.substatus || "LI.FI transfer failed"
          : null,
      metadata,
    };

    const { data: saved, error: activityError } = existing
      ? await supabaseAdmin
          .from("activities")
          .update(row)
          .eq("id", existing.id)
          .select("id, status")
          .single()
      : await supabaseAdmin
          .from("activities")
          .insert({ ...row, occurred_at: now })
          .select("id, status")
          .single();
    if (activityError) throw activityError;

    const { error: transactionError } = await supabaseAdmin.from("activity_transactions").upsert(
      {
        activity_id: saved.id,
        network,
        chain_namespace: chainNamespace,
        tx_hash: txHash,
        event_index: -1,
        status: activityStatus,
        sender_address: body.fromAddress ?? null,
        recipient_address: body.toAddress ?? null,
        occurred_at: now,
        metadata: { tool: metadata.tool, lifiStatus: metadata.lifiStatus },
      },
      { onConflict: "chain_namespace,tx_hash,event_index" },
    );
    if (transactionError) throw transactionError;

    return NextResponse.json({
      id: saved.id,
      status: saved.status,
      lifiStatus: lifiStatus ?? null,
      activityStatus,
    });
  } catch (cause) {
    console.error(cause);
    return NextResponse.json({ error: "Bridge transaction could not be recorded." }, { status: 500 });
  }
}
