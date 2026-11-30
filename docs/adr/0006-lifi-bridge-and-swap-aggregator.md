# 0006. LI.FI로 브릿지·스왑(체인 간 전환) 연동

- 상태: 제안됨
- 날짜: 2026-11-30

## 배경

사용자 자산은 체인·토큰별로 흩어져 있어, 예치 전에 **다른 체인·토큰을 상품에 맞는 것으로 바꾸는** 흐름이 필요하다.

단순 브릿지가 아니라 **네트워크 전환과 스왑을 한 UX에서** 처리하는 것이다. 검토한 방향은 다음과 같다.

- Circle CCTP 직접 연동: USDC↔USDC 체인 이동에는 적합하나, ETH→USDC 등 스왑은 별도 DEX 연동이 필요하고 경로·상태·폴백을 직접 구현해야 한다.
- Across 등 단일 브릿지: 빠르지만 지원 체인·토큰이 좁고, 스왑은 또 다른 프로토콜과 조합해야 한다.
- Uniswap 앱의 crosschain swap: Across+Uniswap 묶음으로 체인 간 스왑 UX는 있으나, aggregator가 아니며 Solana·Arc 등 비 EVM 체인으로 확장하기 어렵다.
- LI.FI / Relay / Socket / Rango 등 aggregator: 브릿지+스왑 견적·실행·상태 추적을 API/SDK로 제공한다.

계정 계층은 Privy 임베디드 EOA를 소유자로 하는 Kernel이며([0001](0001-kernel-smart-account-owned-by-privy-eoa.md)), 실행·가스는 Pimlico다([0002](0002-pimlico-bundler-and-erc20-paymaster.md)). 외부 지갑의 가스리스 UX는 보류 중이다([0004](0004-defer-eip7702-for-external-wallets.md)).

## 결정

- **체인 간 전환(브릿지)과 스왑의 1차 연동 계층으로 LI.FI를 채택한다.** (`@lifi/sdk` 기준, Widget은 프로토타입·참고용으로만 검토)
- 실행 주소는 **Kernel 스마트 계정 주소**를 `fromAddress` / 수신 주소로 쓴다. 서명은 기존과 같이 Privy 임베디드 소유자 EOA + `smartAccountClient`(Pimlico)로 보낸다. Widget만 꽂아 EOA로 실행하게 두지 않는다.
- **도착 체인·토큰 고정은 1차 연동·테스트 범위일 뿐이다.** 처음에는 도착지를 **Base + USDC**(Kernel 잔액)로 고정해 Kernel 실행·Paymaster·상태 추적을 검증한다. 이후 앱 화면에서 사용자가 도착 체인·토큰을 고를 수 있게 확장한다(지원 목록 allowlist·가스·최소 금액 안내 포함). 예치 유입용 기본값으로 Base USDC 추천은 유지할 수 있다.
- 도착 후 Aave·Morpho 예치는 1차에 기존 예치 화면으로 연결하고, 이후 LI.FI destination contract call로 “도착과 동시에 예치”까지 확장할 수 있다.
- CCTP·Across 등은 **직접 1차 연동하지 않는다.** USDC 구간에서 LI.FI가 해당 경로를 고르면 결과적으로 쓰일 수 있다.
- 동일 체인 스왑만 필요할 때는 LI.FI on-chain 라우트 또는 추후 Uniswap/0x를 보조로 둘 수 있으나, 크로스체인 UX의 단일 진입점은 LI.FI로 둔다.
- 외부 지갑(SIWE) 사용자는 [0004](0004-defer-eip7702-for-external-wallets.md)와 같이 Kernel 실행이 없으므로, 브릿지·스왑도 **임베디드 지갑 사용자에게 먼저** 연다.
- 결제 비밀번호가 켜져 있으면 넣기·출금과 같이 실행 전 서버 확인을 적용한다([0003](0003-server-checked-payment-pin.md)).
- 거래내역에는 LI.FI 실행 해시·상태를 기록할 API를 둔다. 크로스체인 완료는 LI.FI status API로 폴링한다.

## 검토한 대안

- **Circle CCTP 직접 + DEX 스왑 자체 구현**: USDC 전용 브릿지는 단순하나, 스왑·다중 브릿지·상태머신을 직접 운영해야 해 제품 범위 대비 비용이 크다.
- **Across 직접 연동**: 속도는 좋지만 선택 폭이 좁고 스왑이 빠진다. Uniswap crosschain과 유사한 한계다.
- **Relay.link**: 속도와 체인 추상화에 강하다. LI.FI와 동급 후보다. 문서·Privy/스마트계정 예시·destination call·라우트 다양성에서 LI.FI를 1순위로 두고, 속도·가스리스 라우트가 부족하면 Relay를 2순위로 재검토한다.
- **Socket/Bungee**: 임베디드 UX에 적합하나 API 표면이 자주 바뀌어 1차 표준으로는 보류한다.
- **Rango**: Solana·비EVM 커버에 유리하다. Solana→Base 수요가 커지면 LI.FI 보완 또는 병행 견적으로 검토한다.
- **Uniswap Trading API / crosschain만 사용**: 가능하나 Across 중심·지원 체인 제한으로 EasyDeFi의 다체인 입금 자산(예: Solana)을 흡수하기 어렵다.

## 기대 결과

- 장점: 한 SDK로 브릿지·스왑·상태 추적을 묶어, 사용자가 자산을 원하는 체인·토큰(1차는 Base USDC)으로 모은 뒤 예치로 이어가기 쉽다.
- 장점: CCTP·Across 등을 직접 유지보수하지 않고도, 견적 시점에 유리한 경로를 고를 수 있다.
- 단점: LI.FI·하위 브릿지/DEX 장애나 정책 변경에 실행이 막힐 수 있다. 수수료·슬리피지·최소 금액은 LI.FI 견적에 의존한다.
- 단점: Kernel + ERC-20 Paymaster와 맞지 않는(네이티브 가스 필수) 라우트는 필터하거나 UX로 안내해야 한다. 스마트계정·Permit(EIP-2612) 호환을 위해 message signing 비활성·표준 approve 경로를 우선한다.
- 단점: Widget 기본 연동은 Kernel 잔액과 어긋나기 쉬워, 커스텀 실행 래퍼를 구현해야 한다.
- 후속(개발 단계):
  1. **D0 준비**: integrator·API 키, 출발 allowlist, 도착 임시 고정(Base USDC)
  2. **D1 견적**: `getRoutes`/`getQuote` + 견적 UI (도착 고정)
  3. **D2 실행**: Kernel + Pimlico로 라우트 실행, PIN, 상태 표시
  4. **D3 기록**: status 폴링, 거래내역 API, 예치 화면 딥링크
  5. **D4 정보구조**: 탭을 바꾸기(브릿지&스왑)로, 입금·출금은 내 자산으로
  6. **D5 도착지 개방**: 앱에서 도착 체인·토큰 선택 (allowlist·가스·최소액)
  7. **D6 확장**: destination call(도착+예치), Solana 출발·Relay 보완은 사용 데이터 보고 재검토
