/**
 * LI.FI Widget 설정 — 도착 allowlist 개방, 기본 추천 Base USDC.
 * EVM + Solana provider.
 */

import { ChainType, type WidgetConfig } from "@lifi/widget";
import { EthereumProvider } from "@lifi/widget-provider-ethereum";
import { SolanaProvider } from "@lifi/widget-provider-solana";
import {
  LIFI_DEFAULT_DESTINATION,
  LIFI_DESTINATION_ALLOWLIST,
  LIFI_KAIA_USDT,
  LIFI_SOURCE_ALLOWLIST,
  LIFI_CHAIN,
  isLifiSolanaChainId,
  listDestinationTokenRefs,
  listSourceTokenRefs,
} from "./config";

export function getLifiWidgetIntegrator() {
  return (
    process.env.NEXT_PUBLIC_LIFI_INTEGRATOR?.trim() ||
    process.env.LIFI_INTEGRATOR?.trim() ||
    "EasyDeFi"
  );
}

export type BuildLifiWidgetConfigOptions = {
  /** 수신 주소 (EVM Kernel 또는 Solana 지갑) */
  toAddress?: string;
  toAddressChainType?: ChainType;
  toAddressName?: string;
  /**
   * 트랜잭션 전송 직전 훅 (결제 PIN 등).
   * approve + bridge 연속 호출에도 동일 Promise를 쓸 수 있게 호출측에서 캐시한다.
   */
  beforeTransaction?: () => Promise<void>;
};

export function buildLifiWidgetConfig(options: BuildLifiWidgetConfigOptions = {}): WidgetConfig {
  const fromChainIds = LIFI_SOURCE_ALLOWLIST.map((chain) => chain.chainId);
  const toChainIds = LIFI_DESTINATION_ALLOWLIST.map((chain) => chain.chainId);
  const fromTokens = listSourceTokenRefs().map(({ chainId, address }) => ({ chainId, address }));
  const toTokens = listDestinationTokenRefs().map(({ chainId, address }) => ({ chainId, address }));

  const config: WidgetConfig = {
    integrator: getLifiWidgetIntegrator(),
    appearance: "light",
    languages: { default: "ko" },
    // EasyDeFi 페이지 제목「바꾸기」만 남기고 Widget「교환」헤더 중복 제거.
    // Widget i18n은 returnEmptyString:false 라 ""면 키명(header.exchange)이 그대로 노출됨 → ZWSP 사용.
    languageResources: {
      ko: {
        header: {
          exchange: "\u200B",
        },
        button: {
          exchange: "바꾸기",
        },
        // Kernel 카운터팩추얼(미배포)은 EasyDeFi에서 정상 — Widget SCA 경고 문구 비움
        warning: {
          message: {
            accountNotDeployedMessage: "\u200B",
          },
        },
        main: {
          featuredTokens: "\u200B",
          myTokens: "\u200B",
          popularTokens: "\u200B",
          allTokens: "\u200B",
          pinnedTokens: "\u200B",
        },
      },
      en: {
        header: {
          exchange: "\u200B",
        },
        button: {
          exchange: "바꾸기",
        },
        warning: {
          message: {
            accountNotDeployedMessage: "\u200B",
          },
        },
        main: {
          featuredTokens: "\u200B",
          myTokens: "\u200B",
          popularTokens: "\u200B",
          allTokens: "\u200B",
          pinnedTokens: "\u200B",
        },
      },
    },
    theme: {
      container: {
        border: "none",
        borderRadius: "16px",
        maxHeight: "100%",
      },
    },
    toChain: LIFI_DEFAULT_DESTINATION.chainId,
    toToken: LIFI_DEFAULT_DESTINATION.tokenAddress,
    disabledUI: {
      toAddress: true,
    },
    hiddenUI: {
      appearance: true,
      toAddress: true,
      addressBookConnectedWallets: true,
      /** Widget 활동(히스토리) 아이콘 — EasyDeFi 거래내역과 중복 */
      history: true,
      /** 최근 검색 구간 숨김 — 보유→전체 단일 목록으로 단순화 */
      recentSearches: true,
    },
    chains: {
      from: { allow: [...fromChainIds] },
      to: { allow: [...toChainIds] },
      types: {
        allow: [ChainType.EVM, ChainType.SVM],
      },
      pinned: [
        {
          chainId: LIFI_DEFAULT_DESTINATION.chainId,
          side: "to",
          label: { text: "추천" },
          tooltip: "예치하기 좋은 Base USDC 기본 도착지",
        },
      ],
    },
    tokens: {
      from: { allow: fromTokens },
      to: { allow: toTokens },
      include: [
        {
          chainId: LIFI_CHAIN.kaia,
          address: LIFI_KAIA_USDT.address,
          symbol: LIFI_KAIA_USDT.symbol,
          decimals: LIFI_KAIA_USDT.decimals,
          name: LIFI_KAIA_USDT.name,
          priceUSD: "1",
        },
      ],
      // featured/popular를 비우면 Widget이 「주요/내/인기 토큰」구간을 만들지 않고
      // 보유 잔고(USD) 순 → 나머지 순의 단일 목록으로 정렬한다.
    },
    providers: [
      EthereumProvider({ disableMessageSigning: true }),
      SolanaProvider(),
    ],
  };

  if (options.toAddress) {
    const chainType =
      options.toAddressChainType ??
      (isLifiSolanaChainId(LIFI_DEFAULT_DESTINATION.chainId) ? ChainType.SVM : ChainType.EVM);
    config.toAddress = {
      name: options.toAddressName ?? (chainType === ChainType.SVM ? "EasyDeFi Solana" : "EasyDeFi Kernel"),
      address: options.toAddress,
      chainType,
    };
  }

  if (options.beforeTransaction) {
    const beforeTransaction = options.beforeTransaction;
    config.sdkConfig = {
      executionOptions: {
        updateTransactionRequestHook: async (txRequest) => {
          await beforeTransaction();
          return txRequest;
        },
      },
    };
  }

  return config;
}
