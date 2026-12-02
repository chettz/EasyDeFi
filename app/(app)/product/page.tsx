"use client";

import Image from "next/image";
import Link from "next/link";
import { formatUnits } from "viem";
import {
  activityIcon,
  activityTitle,
  amountParts,
  listDate,
  statusClass,
  statusLabel,
} from "@/features/transactions/display";
import { Skeleton } from "@/components/ui/Skeleton";
import PageSkeleton from "@/features/loading/PageSkeleton";
import { useHomePortfolio, type HomeState } from "@/hooks/useHomePortfolio";
import { useRecentTransactions } from "@/hooks/useRecentTransactions";

function displayUsdc(value: bigint) {
  const [whole, fraction = ""] = formatUnits(value, 6).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${grouped}.${fraction.padEnd(2, "0").slice(0, 2)}`;
}

function parseApyPercent(apy: string | null) {
  if (!apy) return null;
  const matched = apy.match(/[\d.]+/);
  if (!matched) return null;
  const value = Number(matched[0]);
  return Number.isFinite(value) ? value : null;
}

function estimatedAnnualInterest(amount: bigint, apy: string | null) {
  const percent = parseApyPercent(apy);
  if (percent === null) return null;
  const yearly = Number(formatUnits(amount, 6)) * (percent / 100);
  return displayUsdc(BigInt(Math.round(yearly * 1e6)));
}

function stateCopy(state: HomeState, wallet: bigint, earnTotal: bigint, apy: string | null) {
  if (state === "empty") {
    return {
      subtitle: "아직 넣어 둔 돈이 없어요.",
      cta: "USDC 넣기",
      href: "/product/deposit",
      hint: "넣은 뒤 Aave 같은 상품에 예치하면 이자를 받을 수 있어요.",
    };
  }
  if (state === "funded") {
    return {
      subtitle: "지갑에만 있어요 · 예치 0",
      cta: apy ? `예치해서 이자 받기 · APY ${apy}` : "예치해서 이자 받기",
      href: "/product/earn/aave",
      hint: "지갑에 둔 USDC는 이자가 붙지 않아요.",
    };
  }
  return {
    subtitle: `지갑 ${displayUsdc(wallet)} · 예치 ${displayUsdc(earnTotal)}`,
    cta: "예치 현황 보기",
    href: "/product/assets",
    hint: null as string | null,
  };
}

export default function ProductHome() {
  const { authenticated, loading, failed, state, wallet, earnTotal, total, positions, apy, apyByProduct } =
    useHomePortfolio();
  const { transactions, loading: txLoading, failed: txFailed } = useRecentTransactions();

  if (loading) {
    return <PageSkeleton kind="home" />;
  }

  const copy = stateCopy(state, wallet, earnTotal, apy);
  const primary = [...positions].sort((a, b) => (a.amount === b.amount ? 0 : a.amount > b.amount ? -1 : 1))[0] ?? null;
  const primaryApy = primary ? (apyByProduct[primary.id] ?? null) : apy;
  const apyLabel = (value: string | null) => (value ? `APY ${value}` : null);
  const yearly = primary ? estimatedAnnualInterest(primary.amount, primaryApy) : null;
  const ctaHref =
    state === "earning" && primary ? `/product/assets/portfolio/${primary.id}` : copy.href;
  const showTxAll = authenticated && (state !== "empty" || transactions.length > 0);

  return (
    <main className="wallet-page product-home">
      <section className="home-hero" aria-live="polite">
        <p>총 자산</p>
        <h1>
          {displayUsdc(total)} <span>USDC</span>
        </h1>
        <small>{!authenticated ? "로그인하면 자산이 보여요" : copy.subtitle}</small>
        {authenticated ? (
          <Link href={ctaHref} className="home-cta">
            {copy.cta}
          </Link>
        ) : (
          <Link href="/product/deposit" className="home-cta">
            USDC 넣기
          </Link>
        )}
        {copy.hint ? <p className="home-hint">{copy.hint}</p> : null}
      </section>

      {state === "earning" && primary ? (
        <section className="home-card" aria-label="예치 요약">
          <div className="home-card-row">
            <strong>{primary.name}</strong>
            {apyLabel(primaryApy) ? <span className="home-card-apy">{apyLabel(primaryApy)}</span> : null}
          </div>
          {yearly ? <p className="home-card-meta">예상 연 이자 약 {yearly} USDC</p> : null}
          <p className="home-card-amount">내 예치 {displayUsdc(primary.amount)} USDC</p>
          <Link href={`/product/assets/portfolio/${primary.id}`} className="home-card-link">
            상세 보기
          </Link>
        </section>
      ) : state === "funded" ? (
        <section className="home-card" aria-label="예치 요약">
          <strong>아직 예치한 상품이 없어요</strong>
          <p className="home-card-meta">Aave Base USDC로 이자를 받아보세요.</p>
          <Link href="/product/earn/aave" className="home-card-link">
            상품 보기
          </Link>
        </section>
      ) : (
        <section className="home-card" aria-label="예치 요약">
          <div className="home-card-row">
            <strong>Aave Base USDC</strong>
            {apyLabel(apy) ? <span className="home-card-apy">{apyLabel(apy)}</span> : null}
          </div>
          <p className="home-card-meta">내 예치액 —</p>
          <Link href="/product/earn/aave" className="home-card-link">
            상품 보기
          </Link>
        </section>
      )}

      <section className="home-card home-tx" aria-label="최근 거래">
        <div className="home-card-row">
          <strong>최근 거래</strong>
          {showTxAll ? (
            <Link href="/product/transactions" className="home-card-link">
              전체 보기
            </Link>
          ) : null}
        </div>
        {txLoading ? (
          <div className="sk-tx-list" aria-busy="true" aria-label="불러오는 중">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="sk-tx-row">
                <Skeleton className="sk-circle" width={32} height={32} radius={999} />
                <span className="sk-stack sk-stack-grow">
                  <Skeleton width="42%" height={15} />
                  <Skeleton width="28%" height={12} />
                </span>
                <span className="sk-stack sk-stack-end">
                  <Skeleton width={88} height={15} />
                  <Skeleton width={56} height={12} />
                </span>
              </div>
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <p className="home-card-meta">{txFailed ? "거래내역을 불러오지 못했어요." : "아직 거래가 없어요."}</p>
        ) : (
          <div className="tx-list home-tx-list">
            {transactions.map((transaction) => {
              const amounts = amountParts(transaction);
              return (
                <Link key={transaction.id} href={`/product/transactions/${transaction.id}`}>
                  <span className="tx-icon">
                    <Image src={activityIcon(transaction.type)} alt="" width={16} height={16} />
                  </span>
                  <span className="tx-copy">
                    <strong>{activityTitle(transaction.type, transaction.token_symbol)}</strong>
                    <span>
                      <small>{listDate(transaction.occurred_at, transaction.status)}</small>
                      {transaction.status !== "CONFIRMED" ? (
                        <small className={statusClass(transaction.status)}>{statusLabel(transaction.status)}</small>
                      ) : null}
                    </span>
                  </span>
                  <span className={amounts.incoming ? "tx-money tx-money-in" : "tx-money"}>
                    <b>{amounts.amount}</b>
                    <small>{amounts.usd}</small>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {authenticated && failed ? (
        <p className="wallet-alert" role="alert">
          일부 잔액을 확인하지 못했어요.
        </p>
      ) : null}
    </main>
  );
}
