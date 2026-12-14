import Link from "next/link";
import { MetricHelp } from "@/features/earn/metric-help";
import { getMorphoVaultV2ApyHistory, getMorphoVaultV2Snapshot } from "@/lib/morpho/vault-v2-apy";
import { MORPHO_BASE_CHAIN_ID, MORPHO_PRODUCT_NAME, STEAKHOUSE_PRIME_USDC } from "@/lib/morpho/vault-v2";
import { YieldHero } from "../aave/yield-hero";
import { loadMorphoApyHistory } from "./actions";

export const dynamic = "force-dynamic";

const FAILED = "조회 실패";

const yieldSteps = [
  "내 USDC를 Steakhouse Prime USDC 볼트에 넣어요",
  "볼트가 그 USDC를 여러 대출 시장에 나눠 넣어요",
  "빌린 사람이 내는 이자에서 운용 비용을 뺀 만큼이 내 몫이에요",
] as const;

function formatUsdcAmount(raw: string) {
  const value = Number(raw) / 1_000_000;
  if (!Number.isFinite(value)) return null;
  if (value >= 100_000_000) return `${(value / 100_000_000).toFixed(2)}억 USDC`;
  if (value >= 10_000) {
    return `${(value / 10_000).toLocaleString("ko-KR", { maximumFractionDigits: 1 })}만 USDC`;
  }
  return `${value.toLocaleString("ko-KR", { maximumFractionDigits: 2 })} USDC`;
}

function formatUtilization(totalRaw: string, liquidityRaw: string) {
  const total = Number(totalRaw);
  const liquidity = Number(liquidityRaw);
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(liquidity)) return null;
  const used = Math.max(0, Math.min(1, (total - liquidity) / total));
  return `${(used * 100).toFixed(2)}%`;
}

export default async function MorphoEarnDetailPage() {
  const [snapshot, history] = await Promise.all([
    getMorphoVaultV2Snapshot(STEAKHOUSE_PRIME_USDC, MORPHO_BASE_CHAIN_ID).catch((cause) => {
      console.error(cause);
      return null;
    }),
    getMorphoVaultV2ApyHistory(STEAKHOUSE_PRIME_USDC, MORPHO_BASE_CHAIN_ID, "1년").catch((cause) => {
      console.error(cause);
      return null;
    }),
  ]);
  const apy = snapshot?.apy ?? FAILED;
  const poolRows = [
    ["볼트에 들어간 금액", snapshot ? formatUsdcAmount(snapshot.totalAssets) : null],
    ["지금 꺼낼 수 있는 금액", snapshot ? formatUsdcAmount(snapshot.liquidity) : null],
    ["빌려 간 비율", snapshot ? formatUtilization(snapshot.totalAssets, snapshot.liquidity) : null],
  ] as const;

  return (
    <main className="wallet-page earn-detail">
      <Link href="/product/earn" className="earn-detail-title" aria-label="예치 목록으로 돌아가기">
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M15 18 9 12 15 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {MORPHO_PRODUCT_NAME}
      </Link>
      <YieldHero
        product="morpho"
        apy={apy}
        initialHistory={history}
        loadHistory={loadMorphoApyHistory}
      />
      <section className="earn-detail-metrics" aria-label="볼트 정보">
        <div className="earn-detail-group">
          <h2>볼트 상태</h2>
          {poolRows.map(([label, value]) => (
            <div key={label} className="earn-detail-row">
              <span className="earn-detail-label">
                {label}
                <MetricHelp product="morpho" label={label} />
              </span>
              <strong>{value ?? FAILED}</strong>
            </div>
          ))}
        </div>
        <div className="earn-detail-group">
          <h2>공급 정보</h2>
          <div className="earn-detail-row">
            <span className="earn-detail-label">
              연 수익률
              <MetricHelp product="morpho" label="연 수익률" />
            </span>
            <strong className="earn-detail-apy-value">{apy}</strong>
          </div>
          <div className="earn-detail-row">
            <span className="earn-detail-label">
              받는 토큰
              <MetricHelp product="morpho" label="받는 토큰" />
            </span>
            <strong>{snapshot ? `${snapshot.symbol}(Morpho 예치 토큰)` : FAILED}</strong>
          </div>
        </div>
      </section>
      <section className="earn-detail-yield" aria-labelledby="yield-source-title">
        <Link href="/product/earn/morpho/how" className="earn-detail-yield-title">
          <h2 id="yield-source-title">수익은 어떻게 발생하나요?</h2>
          <span className="earn-detail-more" aria-hidden="true">
            ›
          </span>
        </Link>
        <ol>
          {yieldSteps.map((step, index) => (
            <li key={step}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <p>{step}</p>
            </li>
          ))}
        </ol>
      </section>
      <Link href="/product/earn/morpho/supply" className="earn-detail-submit">
        USDC 넣기/꺼내기
      </Link>
    </main>
  );
}
