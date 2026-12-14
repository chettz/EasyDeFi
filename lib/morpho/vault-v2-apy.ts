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

export type MorphoApyWindow = "1주" | "1달" | "6개월" | "1년";

export type MorphoApyPoint = { date: string; apy: string };

const HISTORY_QUERY = `
  query VaultApy($address: String!, $chainId: Int!, $options: TimeseriesOptions!) {
    vaultV2ByAddress(address: $address, chainId: $chainId) {
      historicalState {
        avgNetApy(options: $options, lookbackHours: 24) { x y }
      }
    }
  }
`;

const HISTORY_RANGE = {
  "1주": { seconds: 7 * 24 * 60 * 60, interval: "DAY" },
  "1달": { seconds: 30 * 24 * 60 * 60, interval: "DAY" },
  "6개월": { seconds: 182 * 24 * 60 * 60, interval: "WEEK" },
  "1년": { seconds: 365 * 24 * 60 * 60, interval: "WEEK" },
} as const;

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

export async function getMorphoVaultV2ApyHistory(
  address: string,
  chainId: number,
  window: MorphoApyWindow,
): Promise<MorphoApyPoint[]> {
  const range = HISTORY_RANGE[window];
  const endTimestamp = Math.floor(Date.now() / 1000);
  const response = await fetch(MORPHO_GRAPHQL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      query: HISTORY_QUERY,
      variables: {
        address,
        chainId,
        options: {
          startTimestamp: endTimestamp - range.seconds,
          endTimestamp,
          interval: range.interval,
        },
      },
    }),
  });
  if (!response.ok) throw new Error("Morpho APY history request failed.");

  const series = (await response.json())?.data?.vaultV2ByAddress?.historicalState?.avgNetApy;
  if (!Array.isArray(series)) throw new Error("Morpho APY history was not returned.");

  return series
    .flatMap((point: { x?: unknown; y?: unknown }) => {
      const time = typeof point?.x === "number" ? point.x : Number(point?.x);
      const rate = typeof point?.y === "number" ? point.y : Number(point?.y);
      if (!Number.isFinite(time) || !Number.isFinite(rate)) return [];
      const millis = time > 1e12 ? time : time * 1000;
      return [{ time: millis, apy: (rate * 100).toFixed(2) }];
    })
    .sort((a, b) => a.time - b.time)
    .map((point) => ({ date: new Date(point.time).toISOString(), apy: point.apy }));
}
