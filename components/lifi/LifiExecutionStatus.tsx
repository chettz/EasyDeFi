"use client";

import type { Route } from "@lifi/sdk";
import { useWidgetEvents, WidgetEvent, type RouteExecutionUpdate } from "@lifi/widget";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { recordBridgeActivity } from "@/features/transactions/record-bridge-activity";
import { LIFI_DEFAULT_DESTINATION } from "@/lib/lifi/config";

type StatusPhase = "idle" | "started" | "updated" | "completed" | "failed";

type StatusState = {
  phase: StatusPhase;
  detail: string;
  routeId?: string;
  txHash?: string;
  lifiStatus?: string;
  substatus?: string;
};

type LifiExecutionStatusProps = {
  getAccessToken?: () => Promise<string | null>;
  /** 완료 후 예치 딥링크 (lab 기본) */
  depositHref?: string;
};

const POLL_MS = 8_000;
const HEX_TX = /^0x[0-9a-fA-F]{64}$/;

/** Widget shared helper와 동일: approve 제외 첫 실행 txHash */
function getSourceTxHash(route?: Route) {
  const actions = (
    route?.steps?.[0] as
      | { execution?: { actions?: Array<{ type?: string; txHash?: string; taskId?: string }> } }
      | undefined
  )?.execution?.actions;
  if (!actions?.length) return undefined;
  const source = actions
    .filter((action) => !["RESET_ALLOWANCE", "SET_ALLOWANCE"].includes(action.type ?? ""))
    .find((action) => action.txHash || action.taskId);
  return source?.txHash || source?.taskId;
}

function summarizeRoute(route: Route) {
  const tool = route.steps?.[0]?.tool;
  const from = route.fromAmountUSD ? `$${route.fromAmountUSD}` : null;
  const to = route.toAmountUSD ? `$${route.toAmountUSD}` : null;
  const bits = [tool, from && to ? `${from} → ${to}` : null].filter(Boolean);
  return bits.join(" · ") || route.id || "route";
}

function formatAction(update: RouteExecutionUpdate) {
  const { type, status, message, substatusMessage } = update.action;
  const head = `${type} · ${status}`;
  const detail = message || substatusMessage;
  return detail ? `${head}: ${detail}` : head;
}

function bridgePayloadFromRoute(route: Route, txHash: string, lifiStatus?: string) {
  const step = route.steps?.[0];
  return {
    txHash,
    routeId: route.id,
    fromChainId: route.fromChainId,
    toChainId: route.toChainId || LIFI_DEFAULT_DESTINATION.chainId,
    fromTokenSymbol: route.fromToken?.symbol,
    fromTokenAddress: route.fromToken?.address,
    fromTokenDecimals: route.fromToken?.decimals,
    fromAmount: route.fromAmount,
    toTokenSymbol: route.toToken?.symbol ?? LIFI_DEFAULT_DESTINATION.tokenSymbol,
    toTokenAddress: route.toToken?.address ?? LIFI_DEFAULT_DESTINATION.tokenAddress,
    toAmount: route.toAmount,
    fromAddress: route.fromAddress ?? step?.action?.fromAddress,
    toAddress: route.toAddress ?? step?.action?.toAddress,
    tool: step?.tool,
    transactionId: step?.transactionId,
    lifiStatus,
  };
}

function pickTxHash(route: Route, actionTxHash?: string) {
  const fromRoute = getSourceTxHash(route);
  const candidate = fromRoute || actionTxHash;
  return candidate && HEX_TX.test(candidate) ? candidate : undefined;
}

/** Widget 실행 이벤트 + LI.FI status 폴링 + 거래내역 기록 + 예치 딥링크 (D3) */
export function LifiExecutionStatus({
  getAccessToken,
  depositHref = "/lab/deposit?from=lifi-bridge-swap",
}: LifiExecutionStatusProps) {
  const widgetEvents = useWidgetEvents();
  const [status, setStatus] = useState<StatusState>({ phase: "idle", detail: "대기 중" });
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (pollTimer.current) clearInterval(pollTimer.current);
    };
  }, []);

  useEffect(() => {
    async function persist(route: Route, txHash: string, lifiStatus?: string) {
      if (!getAccessToken) return;
      try {
        await recordBridgeActivity(bridgePayloadFromRoute(route, txHash, lifiStatus), getAccessToken);
      } catch (cause) {
        console.error("[lifi] bridge activity record failed", cause);
      }
    }

    async function pollOnce(route: Route, txHash: string) {
      if (!getAccessToken) return;
      const token = await getAccessToken();
      if (!token) return;

      const step = route.steps?.[0];
      const params = new URLSearchParams({
        txHash,
        fromChain: String(route.fromChainId),
        toChain: String(route.toChainId || LIFI_DEFAULT_DESTINATION.chainId),
      });
      if (step?.tool && step.tool !== "custom") params.set("bridge", step.tool);
      const fromAddress = route.fromAddress ?? step?.action?.fromAddress;
      if (fromAddress) params.set("fromAddress", fromAddress);
      if (step?.transactionId) params.set("transactionId", step.transactionId);

      const response = await fetch(`/api/lifi/status?${params}`, {
        headers: { authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!response.ok) return;
      const body = (await response.json()) as {
        ok?: boolean;
        status?: { status?: string; substatus?: string; substatusMessage?: string };
      };
      if (!body.ok || !body.status?.status) return;

      const lifiStatus = body.status.status;
      setStatus((prev) => ({
        ...prev,
        lifiStatus,
        substatus: body.status?.substatus ?? body.status?.substatusMessage,
        detail:
          lifiStatus === "DONE"
            ? `LI.FI 완료 — ${summarizeRoute(route)}`
            : lifiStatus === "FAILED"
              ? `LI.FI 실패 — ${body.status?.substatusMessage || body.status?.substatus || "failed"}`
              : `LI.FI ${lifiStatus}${body.status?.substatus ? ` · ${body.status.substatus}` : ""}`,
        phase: lifiStatus === "DONE" ? "completed" : lifiStatus === "FAILED" ? "failed" : prev.phase,
        txHash,
      }));

      await persist(route, txHash, lifiStatus);

      if (lifiStatus === "DONE" || lifiStatus === "FAILED" || lifiStatus === "INVALID") {
        if (pollTimer.current) {
          clearInterval(pollTimer.current);
          pollTimer.current = null;
        }
      }
    }

    function startPolling(route: Route, txHash: string) {
      if (pollTimer.current) clearInterval(pollTimer.current);
      void pollOnce(route, txHash);
      pollTimer.current = setInterval(() => {
        void pollOnce(route, txHash);
      }, POLL_MS);
    }

    const onStarted = (route: Route) => {
      setStatus({
        phase: "started",
        detail: `실행 시작 — ${summarizeRoute(route)}`,
        routeId: route.id,
      });
    };

    const onUpdated = (update: RouteExecutionUpdate) => {
      const txHash = pickTxHash(update.route, update.action.txHash);
      setStatus((prev) => ({
        phase: "updated",
        detail: formatAction(update),
        routeId: update.route.id,
        txHash: txHash || prev.txHash,
        lifiStatus: prev.lifiStatus,
        substatus: prev.substatus,
      }));
      if (txHash) {
        void persist(update.route, txHash, "PENDING");
        startPolling(update.route, txHash);
      }
    };

    const onCompleted = (route: Route) => {
      const txHash = pickTxHash(route);
      setStatus((prev) => ({
        phase: "completed",
        detail: `Widget 완료 — ${summarizeRoute(route)}`,
        routeId: route.id,
        txHash: txHash || prev.txHash,
        lifiStatus: prev.lifiStatus ?? "PENDING",
      }));
      if (txHash) {
        void persist(route, txHash);
        startPolling(route, txHash);
      }
    };

    const onFailed = (update: RouteExecutionUpdate) => {
      const txHash = pickTxHash(update.route, update.action.txHash);
      setStatus({
        phase: "failed",
        detail: formatAction(update) || "실행에 실패했습니다.",
        routeId: update.route.id,
        txHash,
        lifiStatus: "FAILED",
      });
      if (txHash) void persist(update.route, txHash, "FAILED");
      if (pollTimer.current) {
        clearInterval(pollTimer.current);
        pollTimer.current = null;
      }
    };

    widgetEvents.on(WidgetEvent.RouteExecutionStarted, onStarted);
    widgetEvents.on(WidgetEvent.RouteExecutionUpdated, onUpdated);
    widgetEvents.on(WidgetEvent.RouteExecutionCompleted, onCompleted);
    widgetEvents.on(WidgetEvent.RouteExecutionFailed, onFailed);

    return () => {
      widgetEvents.off(WidgetEvent.RouteExecutionStarted, onStarted);
      widgetEvents.off(WidgetEvent.RouteExecutionUpdated, onUpdated);
      widgetEvents.off(WidgetEvent.RouteExecutionCompleted, onCompleted);
      widgetEvents.off(WidgetEvent.RouteExecutionFailed, onFailed);
    };
  }, [getAccessToken, widgetEvents]);

  // 대기(idle) 카드는 노출하지 않음 — 실행이 시작된 뒤에만 표시
  if (status.phase === "idle") return null;

  const color =
    status.lifiStatus === "DONE"
      ? "#0a7a32"
      : status.phase === "failed" || status.lifiStatus === "FAILED"
        ? "#b42318"
        : "#175cd3";

  const showDepositCta = status.lifiStatus === "DONE";

  return (
    <div
      style={{
        marginBottom: "1rem",
        padding: "0.75rem 1rem",
        border: "1px solid #ddd",
        borderRadius: 12,
        background: "#fafafa",
        fontSize: "0.9rem",
        lineHeight: 1.45,
      }}
    >
      <div style={{ fontWeight: 600, color }}>실행 상태 · {status.phase}</div>
      <div style={{ color: "#333", marginTop: 4 }}>{status.detail}</div>
      {status.lifiStatus ? (
        <div style={{ color: "#555", marginTop: 4 }}>
          LI.FI status: {status.lifiStatus}
          {status.substatus ? ` (${status.substatus})` : ""}
        </div>
      ) : null}
      {status.txHash ? (
        <div style={{ color: "#888", marginTop: 4, wordBreak: "break-all" }}>tx: {status.txHash}</div>
      ) : null}
      {status.routeId ? (
        <div style={{ color: "#888", marginTop: 4, wordBreak: "break-all" }}>route: {status.routeId}</div>
      ) : null}
      {showDepositCta ? (
        <p style={{ marginTop: 12 }}>
          <Link
            href={depositHref}
            style={{
              display: "inline-block",
              border: "1px solid #0a7a32",
              color: "#0a7a32",
              borderRadius: 8,
              padding: "0.4rem 0.75rem",
              textDecoration: "none",
              fontWeight: 600,
            }}
          >
            Base USDC 예치하러 가기 →
          </Link>
        </p>
      ) : null}
    </div>
  );
}
