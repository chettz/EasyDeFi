"use client";

import { useEffect, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useDepositAccounts } from "@/hooks/useDepositAccounts";
import { useUsdcPortfolioBalance } from "@/hooks/useUsdcPortfolioBalance";
import { getBaseUsdcSupplyApy } from "@/lib/aave/base-usdc-supply-apy";
import { getBaseUsdcWithdrawable } from "@/lib/aave/supply-base-usdc";
import { getDepositAddress } from "@/lib/deposit/deposit-address";
import { getMorphoVaultV2Assets } from "@/lib/morpho/vault-v2-assets";
import { getMorphoVaultV2Apy } from "@/lib/morpho/vault-v2-apy";
import { PORTFOLIO_PRODUCTS, type PortfolioProduct } from "@/lib/portfolio/position-history";

const STEAKHOUSE_PRIME_USDC = "0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9";
const BASE_CHAIN_ID = 8453;

export type HomePosition = {
  id: PortfolioProduct;
  name: string;
  amount: bigint;
};

export type HomeState = "empty" | "funded" | "earning";

export function useHomePortfolio() {
  const { authenticated } = usePrivy();
  const { accounts, isLoading: accountsLoading } = useDepositAccounts();
  const { mainnetTotal, loading: walletLoading, failed: walletFailed } = useUsdcPortfolioBalance();
  const [positions, setPositions] = useState<HomePosition[] | null>(null);
  const [apyByProduct, setApyByProduct] = useState<Partial<Record<PortfolioProduct, string>>>({});
  const [positionsFailed, setPositionsFailed] = useState(false);

  useEffect(() => {
    if (accountsLoading) return;
    let cancelled = false;
    const base = getDepositAddress("base", accounts);

    Promise.all([
      base ? getBaseUsdcWithdrawable(base) : Promise.resolve(undefined),
      base ? getMorphoVaultV2Assets(base) : Promise.resolve(undefined),
      getBaseUsdcSupplyApy().catch(() => null),
      getMorphoVaultV2Apy(STEAKHOUSE_PRIME_USDC, BASE_CHAIN_ID).catch(() => null),
    ]).then(([aave, morpho, aaveApy, morphoApy]) => {
      if (cancelled) return;
      const next: HomePosition[] = [];
      let failed = false;
      if (typeof aave === "bigint") {
        if (aave > BigInt(0)) next.push({ id: "aave", name: PORTFOLIO_PRODUCTS.aave, amount: aave });
      } else if (base) {
        failed = true;
      }
      if (typeof morpho === "bigint") {
        if (morpho > BigInt(0)) next.push({ id: "morpho", name: PORTFOLIO_PRODUCTS.morpho, amount: morpho });
      } else if (base) {
        failed = true;
      }
      setPositions(next);
      setPositionsFailed(failed);
      setApyByProduct({
        ...(aaveApy ? { aave: aaveApy } : {}),
        ...(morphoApy ? { morpho: morphoApy } : {}),
      });
    });

    return () => {
      cancelled = true;
    };
  }, [accounts, accountsLoading]);

  const wallet = authenticated ? (mainnetTotal ?? BigInt(0)) : BigInt(0);
  const earnTotal = (positions ?? []).reduce((sum, item) => sum + item.amount, BigInt(0));
  const total = wallet + earnTotal;
  const loading = authenticated && (walletLoading || positions === null);
  const apy = apyByProduct.aave ?? null;

  let state: HomeState = "empty";
  if (earnTotal > BigInt(0)) state = "earning";
  else if (wallet > BigInt(0)) state = "funded";

  return {
    authenticated,
    loading,
    failed: walletFailed || positionsFailed,
    state,
    wallet,
    earnTotal,
    total,
    positions: positions ?? [],
    apy,
    apyByProduct,
  };
}
