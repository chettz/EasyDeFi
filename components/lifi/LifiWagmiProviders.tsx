"use client";

import {
  createConfig,
  useEmbeddedSmartAccountConnector,
  WagmiProvider,
  type SetActiveWalletForWagmiType,
} from "@privy-io/wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useCallback, useState, type PropsWithChildren } from "react";
import { http, type EIP1193Provider } from "viem";
import { base, baseSepolia, kaia, mainnet, sepolia } from "viem/chains";
import { createKernelEip1193Provider } from "@/lib/lifi/kernel-eip1193-provider";

const chains = [mainnet, base, sepolia, baseSepolia, kaia] as const;

const wagmiConfig = createConfig({
  chains: [...chains],
  transports: {
    [mainnet.id]: http(process.env.NEXT_PUBLIC_ETHEREUM_RPC_URL),
    [base.id]: http(process.env.NEXT_PUBLIC_BASE_RPC_URL),
    [sepolia.id]: http(process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL),
    [baseSepolia.id]: http(process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL),
    [kaia.id]: http(process.env.NEXT_PUBLIC_KAIA_RPC_URL || "https://public-en.node.kaia.io"),
  },
});

/**
 * Widget wagmi 계정 = Kernel(Eth/Base) 또는 Kaia EOA.
 * 체인 전환은 createKernelEip1193Provider 한 곳에서 처리해 Widget 리마운트를 피한다.
 */
function LifiKernelSmartAccountBridge() {
  useEmbeddedSmartAccountConnector({
    getSmartAccountFromSigner: async ({ signer }: { signer: EIP1193Provider }) => {
      return createKernelEip1193Provider(signer);
    },
  });
  return null;
}

export function LifiWagmiProviders({ children }: PropsWithChildren) {
  const [queryClient] = useState(() => new QueryClient());

  const setActiveWalletForWagmi = useCallback<SetActiveWalletForWagmiType>(({ wallets }) => {
    return (
      wallets.find((wallet) => wallet.walletClientType === "privy") ??
      wallets.find((wallet) => wallet.connectorType === "embedded")
    );
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <WagmiProvider config={wagmiConfig} setActiveWalletForWagmi={setActiveWalletForWagmi}>
        <LifiKernelSmartAccountBridge />
        {children}
      </WagmiProvider>
    </QueryClientProvider>
  );
}
