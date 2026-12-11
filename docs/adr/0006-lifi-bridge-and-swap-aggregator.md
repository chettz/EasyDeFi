# 0006. LI.FI로 브릿지·스왑(체인 간 전환) 연동

- 상태: 승인됨
- 날짜: 2026-11-30
- 갱신: 2026-12-11. 도착지 선택과 Widget 실행이 반영된 구현에 맞춘다.

## 배경

사용자 자산은 체인·토큰별로 흩어져 있어, 예치 전에 **다른 체인·토큰을 상품에 맞는 것으로 바꾸는** 흐름이 필요하다.

단순 브릿지가 아니라 **네트워크 전환과 스왑을 한 UX에서** 처리하는 것이다. 검토한 방향은 다음과 같다.

- Circle CCTP 직접 연동: USDC↔USDC 체인 이동에는 적합하나, ETH→USDC 등 스왑은 별도 DEX 연동이 필요하고 경로·상태·폴백을 직접 구현해야 한다.
- Across 등 단일 브릿지: 빠르지만 지원 체인·토큰이 좁고, 스왑은 또 다른 프로토콜과 조합해야 한다.
- Uniswap 앱의 crosschain swap: Across+Uniswap 묶음으로 체인 간 스왑 UX는 있으나, aggregator가 아니며 Solana·Arc 등 비 EVM 체인으로 확장하기 어렵다.
- LI.FI / Relay / Socket / Rango 등 aggregator: 브릿지+스왑 견적·실행·상태 추적을 API/SDK로 제공한다.

계정 계층은 Privy 임베디드 EOA를 소유자로 하는 Kernel이며([0001](0001-kernel-smart-account-owned-by-privy-eoa.md)), 실행·가스는 Pimlico다([0002](0002-pimlico-bundler-and-erc20-paymaster.md)). 외부 지갑의 가스리스 UX는 보류 중이다([0004](0004-defer-eip7702-for-external-wallets.md)).

## 결정

- **체인 간 전환(브릿지)과 스왑의 연동 계층은 LI.FI다.** 화면은 `@lifi/widget`이고, 견적·상태·가스 안내는 `/api/lifi/quote`, `/api/lifi/status`, `/api/lifi/gas`가 프록시한다.
- Widget이 임베디드 EOA 잔액으로 실행하지 않게, 서명 지갑은 `createKernelEip1193Provider`로 감싼다(`lib/lifi/kernel-eip1193-provider.ts`). 이더리움·Sepolia·Base·Base Sepolia에서는 `eth_sendTransaction`을 Kernel UserOperation으로 보내고, 가스는 Pimlico USDC Paymaster가 정산한다.
- Kaia는 Kernel이 없다. 같은 provider가 Privy 임베디드 EOA로 통과하고, 수신 주소도 EOA다.
- 수신 주소는 도착 체인에 따라 고정하고 Widget의 수신 주소 입력은 숨긴다. EVM(Kaia 제외)은 Kernel, Kaia는 EOA, Solana는 Privy Solana 지갑이다.
- 출발·도착은 allowlist다(`lib/lifi/config.ts`). 기본 추천 도착지는 Base USDC이고, 사용자는 allowlist 안에서 도착 체인·토큰을 고른다.
- allowlist에는 Arc·Solana가 있다. Widget에 연결된 서명 지갑은 이더리움·Sepolia·Base·Base Sepolia·Kaia뿐이다. Arc 실행과 Solana 출발 서명은 이 지갑에 없다.
- 도착과 동시에 예치하는 destination call은 하지 않는다. Base USDC로 도착하면 기존 예치 화면으로 연결한다.
- CCTP·Across 등은 직접 연동하지 않는다. USDC 구간에서 LI.FI가 해당 경로를 고르면 결과적으로 쓰일 수 있다.
- 외부 지갑(SIWE) 사용자는 [0004](0004-defer-eip7702-for-external-wallets.md)와 같이 Kernel 실행이 없으므로 바꾸기를 쓰지 않는다.
- 결제 비밀번호가 켜져 있으면 실행 전 `bridge_swap` 승인을 받는다([0003](0003-server-checked-payment-pin.md)).
- 거래 기록은 `/api/transactions/bridge`다. 크로스체인 완료는 LI.FI status를 폴링해 갱신한다.

## 검토한 대안

- **Circle CCTP 직접 + DEX 스왑 자체 구현**: USDC 전용 브릿지는 단순하나, 스왑·다중 브릿지·상태머신을 직접 운영해야 해 제품 범위 대비 비용이 크다.
- **Across 직접 연동**: 속도는 좋지만 선택 폭이 좁고 스왑이 빠진다. Uniswap crosschain과 유사한 한계다.
- **Relay.link**: 속도와 체인 추상화에 강하다. LI.FI와 동급 후보다. 문서·Privy/스마트계정 예시·destination call·라우트 다양성에서 LI.FI를 1순위로 두고, 속도·가스리스 라우트가 부족하면 Relay를 2순위로 재검토한다.
- **Socket/Bungee**: 임베디드 UX에 적합하나 API 표면이 자주 바뀌어 1차 표준으로는 보류한다.
- **Rango**: Solana·비EVM 커버에 유리하다. Solana→Base 수요가 커지면 LI.FI 보완 또는 병행 견적으로 검토한다.
- **Uniswap Trading API / crosschain만 사용**: 가능하나 Across 중심·지원 체인 제한으로 EasyDeFi의 다체인 입금 자산(예: Solana)을 흡수하기 어렵다.

## 기대 결과

- 장점: 브릿지·스왑·상태 추적을 LI.FI로 묶어, 사용자가 allowlist 안의 체인·토큰으로 자산을 모은 뒤 예치로 이어간다. 기본 추천은 Base USDC다.
- 장점: CCTP·Across 등을 직접 유지보수하지 않고도, 견적 시점에 유리한 경로를 고를 수 있다.
- 단점: LI.FI·하위 브릿지/DEX 장애나 정책 변경에 바꾸기가 막힌다. 수수료·슬리피지·최소 금액은 LI.FI 견적에 의존한다.
- 단점: 서명 지갑은 이더리움·Base 계열과 Kaia만 연결돼 있다. Arc·Solana는 목록에 있어도 그 체인에서 출발하는 실행은 되지 않는다.
- 단점: Widget의 기본 지갑은 Kernel 잔액과 어긋나, EIP-1193 래퍼로 UserOperation을 대신 보낸다. message signing은 끄고 표준 approve를 쓴다.
- 남음: 도착과 동시에 예치하는 destination call, Arc·Solana 출발 실행. Relay 보완은 사용 데이터를 보고 재검토한다.
