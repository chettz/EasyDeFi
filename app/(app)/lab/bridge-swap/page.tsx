"use client";

import { usePrivy } from "@privy-io/react-auth";
import Link from "next/link";
import { BridgeSwapPanel } from "@/features/lifi/BridgeSwapPanel";
import { LIFI_DEFAULT_DESTINATION } from "@/lib/lifi/config";
import { getLifiWidgetIntegrator } from "@/lib/lifi/widget-config";

export default function LabBridgeSwapPage() {
  const { ready, authenticated, login } = usePrivy();

  if (!ready) {
    return (
      <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
        <p>Loading...</p>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
        <p>
          <Link href="/lab">← lab</Link>
        </p>
        <h1>바꾸기 (D5)</h1>
        <p>로그인 후 LI.FI Widget을 확인할 수 있습니다.</p>
        <button type="button" onClick={login} style={{ border: "1px solid #444", padding: "0.5rem 0.75rem" }}>
          Login
        </button>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
      <p>
        <Link href="/lab">← lab</Link>
      </p>
      <h1 style={{ fontSize: "1.25rem", fontWeight: 600 }}>바꾸기 (D5 lab)</h1>
      <p style={{ color: "#555", fontSize: "0.9rem", lineHeight: 1.5 }}>
        D5+Kernel: 출금=스마트지갑(UserOp/Pimlico) · 도착 allowlist · 기본 추천{" "}
        {LIFI_DEFAULT_DESTINATION.tokenSymbol} on Base. integrator <code>{getLifiWidgetIntegrator()}</code>
      </p>
      <div style={{ marginTop: "1.25rem" }}>
        <BridgeSwapPanel
          depositHref="/lab/deposit?from=lifi-bridge-swap"
          assetsHref="/lab/assets"
          showDebugMeta
        />
      </div>
    </main>
  );
}
