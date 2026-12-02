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
 * Widget이 보는 wagmi 계정 = Kernel 스마트지갑.
 * Privy embedded EOA는 signer만 하고, 전송은 Pimlico UserOp.
 * Kaia 출발은 Kernel 없이 EOA를 그대로 쓰므로 이 bridge를 건너뛴다.
 */
function LifiKernelSmartAccountBridge() {
  useEmbeddedSmartAccountConnector({
    getSmartAccountFromSigner: async ({ signer }: { signer: EIP1193Provider }) => {
      return createKernelEip1193Provider(signer);
    },
  });
  return null;
}

type LifiWagmiProvidersProps = PropsWithChildren<{
  /** true면 Kernel 래핑 없이 Privy embedded EOA로 전송 (Kaia 출발) */
  preferEoa?: boolean;
}>;

export function LifiWagmiProviders({ children, preferEoa = false }: LifiWagmiProvidersProps) {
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
        {!preferEoa ? <LifiKernelSmartAccountBridge /> : null}
        {children}
      </WagmiProvider>
    </QueryClientProvider>
  );
}
