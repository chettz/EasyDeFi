"use client";

import { useEffect, useState } from "react";
import {
  LIFI_DEFAULT_DESTINATION,
  LIFI_DESTINATION_ALLOWLIST,
  LIFI_GAS_GUIDANCE,
  findDestinationChain,
  findDestinationToken,
  minHintForSymbol,
} from "@/lib/lifi/config";

type LifiDestinationGuideProps = {
  toChainId?: number;
  toTokenAddress?: string;
  getAccessToken?: () => Promise<string | null>;
};

type GasHint = {
  available: boolean;
  message?: string;
  recommendedLabel?: string;
};

/** D5: 도착 allowlist · 최소액 · 가스 안내 */
export function LifiDestinationGuide({
  toChainId = LIFI_DEFAULT_DESTINATION.chainId,
  toTokenAddress = LIFI_DEFAULT_DESTINATION.tokenAddress,
  getAccessToken,
}: LifiDestinationGuideProps) {
  const chain = findDestinationChain(toChainId);
  const token = findDestinationToken(toChainId, toTokenAddress);
  const minHint = token ? minHintForSymbol(token.symbol) : null;
  const [gasHint, setGasHint] = useState<GasHint | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadGas() {
      if (!getAccessToken) {
        setGasHint(null);
        return;
      }
      try {
        const access = await getAccessToken();
        if (!access || cancelled) return;
        const params = new URLSearchParams({ chainId: String(toChainId) });
        const response = await fetch(`/api/lifi/gas?${params}`, {
          headers: { authorization: `Bearer ${access}` },
          cache: "no-store",
        });
        if (!response.ok || cancelled) return;
        const body = (await response.json()) as {
          ok?: boolean;
          gas?: {
            available?: boolean;
            message?: string;
            recommended?: { symbol?: string; amount?: string; decimals?: number };
          };
        };
        if (!body.ok || !body.gas) return;
        const recommended = body.gas.recommended;
        const recommendedLabel =
          recommended?.symbol && recommended.amount
            ? `권장 가스 여유 ≈ ${recommended.amount} ${recommended.symbol}`
            : undefined;
        setGasHint({
          available: Boolean(body.gas.available),
          message: body.gas.message,
          recommendedLabel,
        });
      } catch {
        if (!cancelled) setGasHint(null);
      }
    }

    void loadGas();
    return () => {
      cancelled = true;
    };
  }, [getAccessToken, toChainId]);

  return (
    <section
      aria-label="도착지 안내"
      style={{
        marginBottom: "1rem",
        padding: "0.75rem 1rem",
        border: "1px solid #e5e5e5",
        borderRadius: 12,
        background: "#f7fafc",
        fontSize: "0.85rem",
        lineHeight: 1.45,
        color: "#333",
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 6 }}>도착지 (allowlist)</div>
      <ul style={{ margin: "0 0 0.75rem", paddingLeft: "1.1rem" }}>
        {LIFI_DESTINATION_ALLOWLIST.map((item) => (
          <li key={item.chainId}>
            {item.label}
            {item.recommended ? " · 추천" : ""}:{" "}
            {item.tokens.map((t) => t.symbol).join(", ")}
          </li>
        ))}
      </ul>
      <div>
        선택: <strong>{chain?.label ?? toChainId}</strong> /{" "}
        <strong>{token?.symbol ?? toTokenAddress.slice(0, 10)}</strong>
        {chain?.recommended && token?.symbol === "USDC" ? " (예치 기본 추천)" : ""}
      </div>
      {minHint ? (
        <div style={{ marginTop: 6 }}>최소액 안내: {minHint.label}</div>
      ) : null}
      <div style={{ marginTop: 8, color: "#555" }}>{LIFI_GAS_GUIDANCE.source}</div>
      <div style={{ marginTop: 4, color: "#555" }}>{LIFI_GAS_GUIDANCE.destination}</div>
      {gasHint?.recommendedLabel ? (
        <div style={{ marginTop: 4, color: "#175cd3" }}>{gasHint.recommendedLabel}</div>
      ) : null}
      {gasHint?.message ? <div style={{ marginTop: 4, color: "#666" }}>{gasHint.message}</div> : null}
      <div style={{ marginTop: 6, color: "#888", fontSize: "0.8rem" }}>{LIFI_GAS_GUIDANCE.paymasterNote}</div>
    </section>
  );
}
