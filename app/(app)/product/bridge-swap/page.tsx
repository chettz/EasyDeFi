"use client";

import { BridgeSwapPanel } from "@/features/lifi/BridgeSwapPanel";

export default function ProductBridgeSwapPage() {
  return (
    <main className="wallet-page move-page bridge-swap-page">
      <h1>바꾸기</h1>
      <p className="wallet-description">
        자산을 다른 네트워크 또는 자산으로 옮기거나 바꿀 수 있어요.
      </p>
      <BridgeSwapPanel
        depositHref="/product/earn?from=lifi-bridge-swap"
        assetsHref="/product/assets"
        showDestinationGuide={false}
      />
    </main>
  );
}
