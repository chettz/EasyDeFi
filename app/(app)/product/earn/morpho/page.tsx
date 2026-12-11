import Link from "next/link";
import { getMorphoVaultV2Snapshot } from "@/lib/morpho/vault-v2-apy";
import { MORPHO_BASE_CHAIN_ID, MORPHO_PRODUCT_NAME, STEAKHOUSE_PRIME_USDC } from "@/lib/morpho/vault-v2";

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
  let snapshot = null;
  try {
    snapshot = await getMorphoVaultV2Snapshot(STEAKHOUSE_PRIME_USDC, MORPHO_BASE_CHAIN_ID);
  } catch (cause) {
    console.error(cause);
  }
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
      <section className="earn-detail-hero" aria-label="연 수익률">
        <p>
          연 수익률
          <span className="earn-detail-help" aria-hidden="true">
            ?
          </span>
        </p>
        <p className="earn-detail-apy">{apy}</p>
      </section>
      <section className="earn-detail-metrics" aria-label="볼트 정보">
        <div className="earn-detail-group">
          <h2>볼트 상태</h2>
          {poolRows.map(([label, value]) => (
            <div key={label} className="earn-detail-row">
              <span className="earn-detail-label">
                {label}
                <span className="earn-detail-help" aria-hidden="true">
                  ?
                </span>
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
              <span className="earn-detail-help" aria-hidden="true">
                ?
              </span>
            </span>
            <strong className="earn-detail-apy-value">{apy}</strong>
          </div>
          <div className="earn-detail-row">
            <span className="earn-detail-label">
              받는 토큰
              <span className="earn-detail-help" aria-hidden="true">
                ?
              </span>
            </span>
            <strong>{snapshot ? `${snapshot.symbol}(Morpho 예치 토큰)` : FAILED}</strong>
          </div>
        </div>
      </section>
      <section className="earn-detail-yield" aria-labelledby="yield-source-title">
        <div className="earn-detail-yield-title">
          <h2 id="yield-source-title">수익은 어떻게 발생하나요?</h2>
        </div>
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
