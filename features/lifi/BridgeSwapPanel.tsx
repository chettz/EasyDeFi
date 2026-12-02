"use client";

import { usePrivy, useWallets } from "@privy-io/react-auth";
import { ChainType } from "@lifi/widget";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Address, EIP1193Provider } from "viem";
import { LifiBridgeSwapWidget } from "@/components/lifi/LifiBridgeSwapWidget";
import { LifiDestinationGuide } from "@/components/lifi/LifiDestinationGuide";
import { LifiWagmiProviders } from "@/components/lifi/LifiWagmiProviders";
import {
  getArcKernelAddresses,
  getBaseKernelAddresses,
  getEthereumKernelAddresses,
} from "@/lib/deposit/kernel-address";
import {
  LIFI_CHAIN,
  LIFI_DEFAULT_DESTINATION,
  isDefaultBaseUsdc,
  isLifiKaiaChainId,
  isLifiSolanaChainId,
} from "@/lib/lifi/config";

type BridgeSwapPanelProps = {
  depositHref: string;
  /** Base USDC가 아닐 때 이동할 자산 화면 */
  assetsHref?: string;
  /** product UI에서는 디버그 주소를 숨김 */
  showDebugMeta?: boolean;
  /** 도착 allowlist·가스·최소액 안내 (lab용, product는 짧은 카피만) */
  showDestinationGuide?: boolean;
};

type KernelByChain = Partial<Record<number, Address>>;

/** Widget + 도착 선택 + 체인별 수신 주소 (EVM Kernel / Kaia EOA / Solana) */
export function BridgeSwapPanel({
  depositHref,
  assetsHref = "/product/assets",
  showDebugMeta = false,
  showDestinationGuide = true,
}: BridgeSwapPanelProps) {
  const { authenticated, getAccessToken, user } = usePrivy();
  const { wallets, ready: walletsReady } = useWallets();
  const [kernels, setKernels] = useState<KernelByChain>({});
  const [kernelError, setKernelError] = useState<string | null>(null);
  const [pinMessage, setPinMessage] = useState<string | null>(null);
  const [fromChainId, setFromChainId] = useState<number | undefined>(undefined);
  const [toChainId, setToChainId] = useState<number>(LIFI_DEFAULT_DESTINATION.chainId);
  const [toTokenAddress, setToTokenAddress] = useState<string>(LIFI_DEFAULT_DESTINATION.tokenAddress);

  const embeddedWallet = wallets.find((wallet) => wallet.walletClientType === "privy");
  const eoaAddress = embeddedWallet?.address as Address | undefined;
  const solanaAddress = useMemo(() => {
    const account = user?.linkedAccounts.find(
      (item) => item.type === "wallet" && item.chainType === "solana",
    );
    return account && "address" in account ? account.address : undefined;
  }, [user]);

  useEffect(() => {
    if (!authenticated || !walletsReady || !embeddedWallet) {
      setKernels({});
      return;
    }

    let cancelled = false;

    async function loadKernels() {
      try {
        const provider = (await embeddedWallet!.getEthereumProvider()) as EIP1193Provider;
        const request = provider.request.bind(provider);
        const [baseAddresses, ethAddresses, arcAddresses] = await Promise.all([
          getBaseKernelAddresses(request),
          getEthereumKernelAddresses(request),
          getArcKernelAddresses(request),
        ]);
        if (cancelled) return;
        const next: KernelByChain = {
          [LIFI_CHAIN.base]: baseAddresses.base,
          [LIFI_CHAIN.baseSepolia]: baseAddresses.baseSepolia,
          [LIFI_CHAIN.ethereum]: ethAddresses.ethereum,
          [LIFI_CHAIN.sepolia]: ethAddresses.sepolia,
          [LIFI_CHAIN.arc]: arcAddresses.arc,
          [LIFI_CHAIN.arcTestnet]: arcAddresses.arcTestnet,
        };
        setKernels(next);
        setKernelError(
          next[LIFI_DEFAULT_DESTINATION.chainId] ? null : "기본(Base) Kernel 주소를 계산하지 못했습니다.",
        );
      } catch (cause) {
        if (cancelled) return;
        setKernels({});
        setKernelError(cause instanceof Error ? cause.message : "Kernel 주소 계산 실패");
      }
    }

    void loadKernels();
    return () => {
      cancelled = true;
    };
  }, [authenticated, walletsReady, embeddedWallet]);

  const isSolanaDest = isLifiSolanaChainId(toChainId);
  const isKaiaDest = isLifiKaiaChainId(toChainId);
  const isKaiaSource = fromChainId !== undefined && isLifiKaiaChainId(fromChainId);
  /** Kaia 출발은 Kernel UserOp가 아니라 Privy EOA로 전송 */
  const preferEoa = isKaiaSource;

  const toAddress = useMemo(() => {
    if (isSolanaDest) return solanaAddress;
    if (isKaiaDest) return eoaAddress;
    return kernels[toChainId] ?? kernels[LIFI_DEFAULT_DESTINATION.chainId];
  }, [isSolanaDest, isKaiaDest, solanaAddress, eoaAddress, kernels, toChainId]);

  const toAddressName = isSolanaDest
    ? "EasyDeFi Solana"
    : isKaiaDest
      ? "EasyDeFi EOA (Kaia)"
      : "EasyDeFi Kernel";

  const toAddressChainType = isSolanaDest ? ChainType.SVM : ChainType.EVM;

  const onDestinationChange = useCallback(
    (next: { fromChainId?: number; toChainId?: number; toToken?: string }) => {
      if (typeof next.fromChainId === "number" && Number.isFinite(next.fromChainId)) {
        setFromChainId(next.fromChainId);
      }
      if (typeof next.toChainId === "number" && Number.isFinite(next.toChainId)) {
        setToChainId(next.toChainId);
      }
      if (typeof next.toToken === "string" && next.toToken) {
        setToTokenAddress(next.toToken);
      }
    },
    [],
  );

  const earnHref = isDefaultBaseUsdc(toChainId, toTokenAddress) ? depositHref : assetsHref;

  const missingDestWallet = isSolanaDest
    ? !solanaAddress
    : isKaiaDest
      ? !eoaAddress
      : !kernels[toChainId] && Boolean(kernels[LIFI_DEFAULT_DESTINATION.chainId]);

  return (
    <div>
      {showDestinationGuide ? (
        <LifiDestinationGuide
          toChainId={toChainId}
          toTokenAddress={toTokenAddress}
          getAccessToken={getAccessToken}
        />
      ) : null}
      {showDebugMeta ? (
        <p className="wallet-description" style={{ marginBottom: "0.75rem" }}>
          수신(
          {isSolanaDest ? "Solana" : isKaiaDest ? "Kaia EOA" : `Kernel · chain ${toChainId}`}
          ): {kernelError ?? toAddress ?? "계산 중…"}
          <br />
          서명(owner EOA): {eoaAddress ?? "embedded 없음"}
          <br />
          출발 모드: {preferEoa ? "Kaia EOA" : "Kernel UserOp"}
        </p>
      ) : null}
      {pinMessage ? (
        <p className="wallet-alert" role="alert">
          {pinMessage}
        </p>
      ) : null}
      {missingDestWallet ? (
        <p className="wallet-alert" role="status">
          {isSolanaDest
            ? "Solana 지갑 주소가 없어 수신지를 고정하지 못했습니다."
            : isKaiaDest
              ? "Privy embedded EOA 주소가 없어 Kaia 수신지를 고정하지 못했습니다."
              : "선택 체인 Kernel이 없어 기본 Base Kernel로 수신합니다. 도착 체인을 다시 확인해 주세요."}
        </p>
      ) : null}
      <LifiWagmiProviders key={preferEoa ? "eoa" : "kernel"} preferEoa={preferEoa}>
        <LifiBridgeSwapWidget
          toAddress={toAddress}
          toAddressName={toAddressName}
          toAddressChainType={toAddressChainType}
          onPinError={setPinMessage}
          getAccessToken={getAccessToken}
          depositHref={earnHref}
          onDestinationChange={onDestinationChange}
        />
      </LifiWagmiProviders>
    </div>
  );
}
