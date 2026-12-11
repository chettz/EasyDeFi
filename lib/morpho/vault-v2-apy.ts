/**
 * vault address와 chainId를 입력하면 Morpho Vault V2 avgNetAPY를 리턴
 */

// Morpho 상태 조회 url
const MORPHO_GRAPHQL = "https://api.morpho.org/graphql";

const QUERY = `
  query Vault($address: String!, $chainId: Int!) {
    vaultV2ByAddress(address: $address, chainId: $chainId) {
      symbol
      avgNetApy
      totalAssets
      liquidity
    }
  }
`;

export type MorphoVaultSnapshot = {
  apy: string;
  symbol: string;
  totalAssets: string;
  liquidity: string;
};

function readAmount(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value.toString();
  if (typeof value === "string" && /^\d+$/.test(value)) return value;
  return null;
}

// address : vault address
export async function getMorphoVaultV2Apy(address: string, chainId: number) {
  const response = await fetch(MORPHO_GRAPHQL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      query: QUERY,
      variables: { address, chainId },
    }),
  });
  if (!response.ok) throw new Error("Morpho APY request failed.");

  const body = await response.json();
  const avgNetApy = body?.data?.vaultV2ByAddress?.avgNetApy;
  if (typeof avgNetApy !== "number" || !Number.isFinite(avgNetApy)) {
    throw new Error("Morpho APY was not returned.");
  }
  return `${(avgNetApy * 100).toFixed(2)}%`;
}

export async function getMorphoVaultV2Snapshot(address: string, chainId: number): Promise<MorphoVaultSnapshot> {
  const response = await fetch(MORPHO_GRAPHQL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      query: QUERY,
      variables: { address, chainId },
    }),
  });
  if (!response.ok) throw new Error("Morpho vault request failed.");

  const vault = (await response.json())?.data?.vaultV2ByAddress;
  const avgNetApy = vault?.avgNetApy;
  const totalAssets = readAmount(vault?.totalAssets);
  const liquidity = readAmount(vault?.liquidity);
  if (typeof avgNetApy !== "number" || !Number.isFinite(avgNetApy) || !totalAssets || !liquidity) {
    throw new Error("Morpho vault detail was not returned.");
  }
  return {
    apy: `${(avgNetApy * 100).toFixed(2)}%`,
    symbol: typeof vault.symbol === "string" && vault.symbol ? vault.symbol : "steakUSDC",
    totalAssets,
    liquidity,
  };
}
