import Image from "next/image";
import Link from "next/link";

export type ProductExplainContent = {
  backHref: string;
  eyebrow: string;
  lead: string;
  flow: readonly string[];
  apy: readonly string[];
  accrual: string;
  risks: readonly { title: string; body: string }[];
  incident: string;
  role: string;
  links: readonly { label: string; href: string }[];
};

const AAVE_POOL = "0xA238Dd80C259a72e81d7e4664a9801593F98d1c5";
const MORPHO_VAULT = "0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9";
const BASE_USDC = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";

export const aaveExplain = {
  backHref: "/product/earn/aave",
  eyebrow: "Aave USDC 예치 · 공동 풀 · Base 네트워크",
  lead: "내 USDC는 Aave라는 공동 풀에 들어가요. 다른 코인을 담보로 맡긴 사람들이 그 풀에서 USDC를 빌려 가고, 이용료를 내요. 그 이용료의 90%가 예치한 사람들에게, 10%가 Aave DAO에 가요.",
  flow: [
    "나 → Aave 공동 풀 (USDC 1억 8,188만 개)",
    "빌려 가는 사람: ETH·cbBTC 등을 담보로 맡기고 USDC를 빌림",
    "빌린 사람이 내는 이용료 → 90% 예치자 · 10% Aave DAO",
    "규칙(금리·한도)은 Aave DAO 투표로 바뀌어요",
  ],
  apy: [
    '수익률은 "빌려 가는 사람이 얼마나 많은가"로 매 순간 정해져요. 빌리는 사람이 늘면 오르고, 줄면 내려요. 최근 1년 하루 평균은 2.3~6.5% 사이였어요. 과거 실적이 앞으로의 수익률을 보장하지 않아요.',
    "표시된 수익률은 Aave DAO 몫 10%를 뺀 숫자예요. 저희가 받는 수수료는 없어요.",
  ],
  accrual:
    "따로 받을 필요가 없어요. 예치 잔액 숫자가 매 순간 조금씩 늘어나요. 꺼낼 때 늘어난 금액까지 USDC로 돌려받아요.",
  risks: [
    {
      title: "프로그램",
      body: "금고 역할을 하는 코드에 결함이 있거나 해킹당하면 일부 또는 전부 잃을 수 있어요. 감사를 여러 번 받았지만 감사가 위험을 없애지는 못해요.",
    },
    {
      title: "빌려 간 돈이 안 돌아옴",
      body: "빌린 사람의 담보가 폭락해 팔아도 빚에 못 미치면, 그 차액을 예치한 사람들이 나눠 져요. Base의 Aave에는 이 손실을 대신 메워 주는 장치가 없어요.",
    },
    {
      title: "바로 못 꺼냄",
      body: "풀의 돈이 거의 다 빌려 나가 있으면 상환될 때까지 기다려야 해요. 예치한 금액은 그대로고 수익도 붙지만, 꺼내고 싶을 때 못 꺼낼 수 있어요. 지금 바로 꺼낼 수 있는 돈은 예치금의 9.5%예요.",
    },
    {
      title: "USDC 자체",
      body: "USDC가 1달러 아래로 떨어지면(2023년 3월 0.87달러까지 떨어진 적 있어요) 개수는 그대로라도 가치가 줄어요. 발행사가 특정 주소를 동결할 권한도 있어요.",
    },
    {
      title: "규칙을 바꾸는 사람",
      body: "Aave DAO가 투표로 금리 규칙·한도를 바꾸고, 문제가 생기면 예치·인출을 멈출 수 있어요. 2023년 11월 약 9일간 일부 시장을 멈춘 적 있어요.",
    },
    {
      title: "네트워크",
      body: "Base는 Coinbase가 혼자 운영하는 서버로 돌아가요. 이 서버가 멈추면(2025년 8월 ~33분, 2026년 6월 약 1시간) 그동안 예치·인출·이동이 모두 안 돼요. 자산은 그대로예요.",
    },
  ],
  incident:
    "Aave에서 USDC를 예치한 금액이 깎인 사례는 저희가 확인한 범위(2022~2026년 10월)에서 없어요. 다만 2026년 4월에 다른 자산(WETH) 예치자들이 며칠간 꺼내지 못한 일이 있었어요.",
  role: "저희는 화면만 제공해요. 예치한 돈은 Aave에 있고, 저희 서비스가 없어져도 그대로 남아요. 저희는 수수료를 받지 않고, 어느 상품이 더 낫다고 추천하지 않아요. 이 화면의 수익률과 숫자는 참고용이에요. 예치할지는 직접 판단해 주세요.",
  links: [
    {
      label: "Aave 원본 페이지",
      href: `https://app.aave.com/reserve-overview/?underlyingAsset=${BASE_USDC}&marketName=proto_base_v3`,
    },
    {
      label: "감사 보고서 목록",
      href: "https://github.com/aave-dao/aave-v3-origin/tree/main/audits",
    },
    {
      label: "풀 주소 0xA238…d1c5 (블록 탐색기)",
      href: `https://basescan.org/address/${AAVE_POOL}`,
    },
  ],
} as const satisfies ProductExplainContent;

export const morphoExplain = {
  backHref: "/product/earn/morpho",
  eyebrow: "Morpho 볼트 예치 · 운용 Steakhouse Financial · Base 네트워크",
  lead: '내 USDC는 Steakhouse Financial이 운용하는 볼트에 들어가요. 볼트는 그 돈을 "cbBTC 담보 대출", "ETH 담보 대출"처럼 담보 종류별로 나뉜 작은 풀에 나눠 빌려줘요. 빌려 간 사람이 내는 이용료가 그대로 볼트 가치에 더해져요.',
  flow: [
    "나 → Steakhouse 볼트 (USDC 2억 7,215만 개)",
    "볼트 → cbBTC 담보 풀 95.5% · ETH 담보 풀 4.5%",
    "빌린 사람이 내는 이용료 → 100% 예치자 (운용사 수수료 0%)",
    "어디에 얼마 빌려줄지는 Steakhouse가 정해요",
  ],
  apy: [
    '수익률은 "빌려 가는 사람이 얼마나 많은가"로 매 순간 정해져요. 최근 1년 하루 평균은 2.6~9.1% 사이였어요. 9%대는 예치금이 100만 달러도 안 되던 초기(2025년 11월~2026년 1월) 값이에요. 과거 실적이 앞으로의 수익률을 보장하지 않아요.',
    "운용사 수수료는 지금 0%예요. 다만 예고 없이 올릴 수 있어요(최대 성과 50%, 관리 연 5%). 저희가 받는 수수료는 없어요.",
  ],
  accrual:
    "따로 받을 필요가 없어요. 볼트 지분 1개의 가치가 조금씩 올라요(지난 1년 1.000 → 1.044 USDC). 꺼낼 때 그 가치만큼 USDC로 돌려받아요. 손실이 나면 이 가치가 내려가요.",
  risks: [
    {
      title: "프로그램",
      body: "금고 역할을 하는 코드에 결함이 있거나 해킹당하면 일부 또는 전부 잃을 수 있어요. 코드는 바꿀 수 없게 고정돼 있고 감사를 여러 번 받았지만, 감사가 위험을 없애지는 못해요.",
    },
    {
      title: "빌려 간 돈이 안 돌아옴",
      body: "빌린 사람의 담보가 폭락해 팔아도 빚에 못 미치면, 그 차액을 예치한 사람들이 나눠 져요. 이 손실을 메워 주는 장치는 없어요. 지금은 예치금의 95%가 cbBTC 담보 한 곳에 몰려 있어서, cbBTC가 급락하면 영향이 커요.",
    },
    {
      title: "바로 못 꺼냄",
      body: "빌려준 풀의 돈이 거의 다 빌려 나가 있으면 상환될 때까지 기다려야 해요. 예치한 금액은 그대로고 수익도 붙지만, 꺼내고 싶을 때 못 꺼낼 수 있어요. 지금 바로 꺼낼 수 있는 돈은 예치금의 61%예요.",
    },
    {
      title: "USDC와 담보 자체",
      body: "USDC가 1달러 아래로 떨어지면(2023년 3월 0.87달러까지 떨어진 적 있어요) 개수는 그대로라도 가치가 줄어요. 담보인 cbBTC·ETH가 급락하면 2번으로 이어져요.",
    },
    {
      title: "운용 규칙을 바꾸는 사람",
      body: "Steakhouse가 어디에 빌려줄지, 수수료를 얼마 뗄지 정해요. 새 투자처 추가나 한도 상향은 7일 전에 예고되지만, 수수료 변경은 예고 없이 가능해요. 운용사가 판단을 잘못하면 손실은 예치자 몫이에요.",
    },
    {
      title: "네트워크",
      body: "Base는 Coinbase가 혼자 운영하는 서버로 돌아가요. 이 서버가 멈추면(2025년 8월 ~33분, 2026년 6월 약 1시간) 그동안 예치·인출·이동이 모두 안 돼요. 자산은 그대로예요.",
    },
  ],
  incident:
    "이 볼트에서 손실이 난 적은 없어요(2025년 10월 시작). 다른 운용사의 Morpho 볼트에서는 2025년 11월에 고위험 담보 때문에 예치금의 3.6%가 손실로 확정된 일이 있어요. 같은 Morpho라도 운용사마다 담보 기준이 달라요.",
  role: "저희는 화면만 제공해요. 예치한 돈은 Morpho 볼트에 있고, 저희 서비스가 없어져도 그대로 남아요. 저희는 수수료를 받지 않고, 어느 상품이 더 낫다고 추천하지 않아요. 이 화면의 수익률과 숫자는 참고용이에요. 예치할지는 직접 판단해 주세요.",
  links: [
    {
      label: "Morpho 원본 페이지",
      href: `https://app.morpho.org/base/vault/${MORPHO_VAULT}/steakhouse-prime-usdc`,
    },
    {
      label: "Steakhouse 상품 설명",
      href: "https://www.steakhouse.financial/docs/products/vault-products/current/prime-instant",
    },
    {
      label: "볼트 주소 0xbeef…73C9 (블록 탐색기)",
      href: `https://basescan.org/address/${MORPHO_VAULT}`,
    },
  ],
} as const satisfies ProductExplainContent;

export function ProductExplain({ content }: { content: ProductExplainContent }) {
  return (
    <main className="wallet-page earn-explain">
      <div className="earn-explain-title">
        <Link href={content.backHref} className="wallet-back" aria-label="상품 화면으로 돌아가기">
          <Image src="/figma/wallet-back.svg" alt="" width={24} height={24} />
        </Link>
        <h1>이 상품은 어떻게 작동하나요</h1>
      </div>
      <p className="earn-explain-eyebrow">{content.eyebrow}</p>
      <section className="earn-explain-block">
        <h2>돈은 이렇게 흘러요</h2>
        <p>{content.lead}</p>
      </section>
      <ul className="earn-explain-flow">
        {content.flow.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <section className="earn-explain-block">
        <h2>수익률이 바뀌는 이유</h2>
        {content.apy.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </section>
      <section className="earn-explain-block">
        <h2>수익이 쌓이는 방식</h2>
        <p>{content.accrual}</p>
      </section>
      <section className="earn-explain-risks">
        <h2>알아 둘 위험 6가지</h2>
        <ol>
          {content.risks.map((risk, index) => (
            <li key={risk.title}>
              <div>
                <span>{index + 1}</span>
                <strong>{risk.title}</strong>
              </div>
              <p>{risk.body}</p>
            </li>
          ))}
        </ol>
      </section>
      <aside className="earn-explain-incident">
        <h2>실제로 있었던 일</h2>
        <p>{content.incident}</p>
      </aside>
      <section className="earn-explain-block">
        <h2>저희가 하는 것, 안 하는 것</h2>
        <p>{content.role}</p>
      </section>
      <section className="earn-explain-links">
        <h2>직접 확인하기</h2>
        <ul>
          {content.links.map((link) => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noopener noreferrer">
                <span>{link.label}</span>
                <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
