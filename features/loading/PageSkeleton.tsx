import { Skeleton } from "@/components/ui/Skeleton";

export type PageSkeletonKind =
  | "home"
  | "assets"
  | "assets-token"
  | "transactions"
  | "transaction-detail"
  | "wallet"
  | "earn"
  | "transfer"
  | "generic";

function TxRowSkeleton() {
  return (
    <div className="sk-tx-row">
      <Skeleton className="sk-circle" width={32} height={32} radius={999} />
      <div className="sk-stack sk-stack-grow">
        <Skeleton width="42%" height={15} />
        <Skeleton width="28%" height={12} />
      </div>
      <div className="sk-stack sk-stack-end">
        <Skeleton width={88} height={15} />
        <Skeleton width={56} height={12} />
      </div>
    </div>
  );
}

function AssetRowSkeleton() {
  return (
    <div className="sk-asset-row">
      <Skeleton className="sk-circle" width={32} height={32} radius={999} />
      <Skeleton width="36%" height={16} />
      <Skeleton width={72} height={16} style={{ marginLeft: "auto" }} />
    </div>
  );
}

export default function PageSkeleton({ kind = "generic" }: { kind?: PageSkeletonKind }) {
  if (kind === "home") {
    return (
      <main className="wallet-page product-home sk-page" aria-busy="true" aria-label="불러오는 중">
        <section className="sk-home-hero">
          <Skeleton width={48} height={13} />
          <Skeleton width="58%" height={36} radius={8} />
          <Skeleton width="46%" height={14} />
          <Skeleton width="100%" height={52} radius={12} />
          <Skeleton width="72%" height={13} />
        </section>
        <section className="home-card sk-card">
          <div className="sk-row">
            <Skeleton width="48%" height={16} />
            <Skeleton width={72} height={15} />
          </div>
          <Skeleton width="56%" height={14} />
          <Skeleton width="64%" height={20} />
          <Skeleton width={64} height={14} />
        </section>
        <section className="home-card sk-card">
          <div className="sk-row">
            <Skeleton width={72} height={16} />
            <Skeleton width={52} height={12} />
          </div>
          <div className="sk-tx-list">
            <TxRowSkeleton />
            <TxRowSkeleton />
            <TxRowSkeleton />
            <TxRowSkeleton />
          </div>
        </section>
      </main>
    );
  }

  if (kind === "assets") {
    return (
      <main className="wallet-page assets-page sk-page" aria-busy="true" aria-label="불러오는 중">
        <Skeleton width={72} height={28} radius={8} />
        <section className="sk-assets-total">
          <Skeleton width={48} height={13} />
          <Skeleton width="48%" height={32} radius={8} />
        </section>
        <div className="sk-row sk-assets-actions">
          <Skeleton width={72} height={36} radius={999} />
          <Skeleton width={72} height={36} radius={999} />
        </div>
        <section className="sk-stack" style={{ gap: 12 }}>
          <Skeleton width={40} height={16} />
          <AssetRowSkeleton />
          <AssetRowSkeleton />
          <AssetRowSkeleton />
        </section>
        <section className="sk-stack" style={{ gap: 12, marginTop: 12 }}>
          <Skeleton width={64} height={16} />
          <AssetRowSkeleton />
          <AssetRowSkeleton />
        </section>
      </main>
    );
  }

  if (kind === "assets-token") {
    return (
      <main className="wallet-page assets-page assets-token sk-page" aria-busy="true" aria-label="불러오는 중">
        <Skeleton width={72} height={24} />
        <section className="sk-stack sk-token-summary">
          <div className="sk-row" style={{ gap: 12 }}>
            <Skeleton className="sk-circle" width={48} height={48} radius={999} />
            <Skeleton width={64} height={20} />
          </div>
          <Skeleton width="40%" height={28} radius={8} />
          <Skeleton width="28%" height={14} />
        </section>
        <section className="sk-stack" style={{ gap: 12 }}>
          <AssetRowSkeleton />
          <AssetRowSkeleton />
          <AssetRowSkeleton />
          <AssetRowSkeleton />
        </section>
      </main>
    );
  }

  if (kind === "transactions") {
    return (
      <main className="wallet-page tx-page sk-page" aria-busy="true" aria-label="불러오는 중">
        <section className="sk-stack" style={{ gap: 8 }}>
          <Skeleton width={88} height={28} radius={8} />
          <Skeleton width="88%" height={14} />
          <Skeleton width="64%" height={14} />
        </section>
        <Skeleton width={84} height={32} radius={999} />
        <div className="sk-tx-list">
          <TxRowSkeleton />
          <TxRowSkeleton />
          <TxRowSkeleton />
          <TxRowSkeleton />
          <TxRowSkeleton />
          <TxRowSkeleton />
        </div>
      </main>
    );
  }

  if (kind === "transaction-detail") {
    return (
      <main className="wallet-page tx-page sk-page" aria-busy="true" aria-label="불러오는 중">
        <Skeleton width={120} height={24} />
        <section className="sk-stack sk-detail" style={{ gap: 16 }}>
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="sk-row">
              <Skeleton width={72} height={13} />
              <Skeleton width={index === 0 ? "42%" : "36%"} height={16} style={{ marginLeft: "auto" }} />
            </div>
          ))}
        </section>
      </main>
    );
  }

  if (kind === "wallet") {
    return (
      <main className="wallet-page wallet-settings sk-page" aria-busy="true" aria-label="불러오는 중">
        <Skeleton width={72} height={28} radius={8} />
        <section className="sk-stack" style={{ gap: 0 }}>
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="sk-settings-row">
              <Skeleton width="34%" height={15} />
              <Skeleton width="28%" height={15} />
            </div>
          ))}
        </section>
      </main>
    );
  }

  if (kind === "earn") {
    return (
      <main className="wallet-page earn-page sk-page" aria-busy="true" aria-label="불러오는 중">
        <section className="sk-stack" style={{ gap: 8 }}>
          <Skeleton width={48} height={28} radius={8} />
          <Skeleton width={140} height={14} />
        </section>
        <section className="sk-stack" style={{ gap: 0 }}>
          {Array.from({ length: 2 }, (_, index) => (
            <div key={index} className="sk-earn-card">
              <Skeleton className="sk-circle" width={40} height={40} radius={999} />
              <div className="sk-stack sk-stack-grow">
                <Skeleton width="55%" height={16} />
                <Skeleton width="32%" height={13} />
              </div>
              <Skeleton width={56} height={18} />
            </div>
          ))}
        </section>
      </main>
    );
  }

  if (kind === "transfer") {
    return (
      <main className="wallet-page move-page sk-page" aria-busy="true" aria-label="불러오는 중">
        <Skeleton width={64} height={28} radius={8} />
        <section className="sk-stack" style={{ gap: 8 }}>
          <Skeleton width={96} height={13} />
          <Skeleton width="52%" height={28} radius={8} />
        </section>
        <div className="sk-row sk-assets-actions">
          <Skeleton width={88} height={40} radius={999} />
          <Skeleton width={88} height={40} radius={999} />
        </div>
      </main>
    );
  }

  return (
    <main className="wallet-page sk-page sk-generic" aria-busy="true" aria-label="불러오는 중">
      <div className="sk-stack" style={{ gap: 10, width: "100%", maxWidth: 220 }}>
        <Skeleton width="100%" height={10} radius={4} />
        <Skeleton width="78%" height={10} radius={4} />
        <Skeleton width="56%" height={10} radius={4} />
      </div>
    </main>
  );
}
