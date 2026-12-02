"use client";

import { PrivyProvider } from "@privy-io/react-auth";
import { toSolanaWalletConnectors } from "@privy-io/react-auth/solana";
import { base, baseSepolia, kaia, kairos, mainnet, sepolia } from "viem/chains";
import { RegisterWalletAddresses } from "@/components/RegisterWalletAddresses";
import { RetryPendingActivities } from "@/components/RetryPendingActivities";
import { PaymentPinProvider } from "@/features/payment-pin/PaymentPinProvider";

const solanaConnectors = toSolanaWalletConnectors({
  shouldAutoConnect: true,
});

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PrivyProvider
      appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID!}
      config={{
        loginMethods: ["google", "email", "wallet"],
        defaultChain: baseSepolia,
        // LI.FI Widget(D1) allowlist + 기존 Kaia 지원
        supportedChains: [baseSepolia, base, mainnet, sepolia, kaia, kairos],
        appearance: {
          walletChainType: "ethereum-only",
          walletList: [
            "metamask",
            "phantom",
            "detected_ethereum_wallets",
            "detected_solana_wallets",
          ],
        },
        externalWallets: {
          solana: {
            connectors: solanaConnectors,
          },
        },
        // Privy embedded EOA는 custom Kernel의 signer로, Solana wallet은 native wallet으로 사용
        embeddedWallets: {
          showWalletUIs: false,
          ethereum: {
            createOnLogin: "users-without-wallets",
          },
          solana: {
            createOnLogin: "users-without-wallets",
          },
        },
      }}
    >
      <PaymentPinProvider>
        <RegisterWalletAddresses />
        <RetryPendingActivities />
        {children}
      </PaymentPinProvider>
    </PrivyProvider>
  );
}
