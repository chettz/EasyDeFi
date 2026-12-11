# 0007. Base USDC 예치에 Morpho Vault V2 추가

- 상태: 승인됨
- 날짜: 2026-12-11

## 배경

Aave Base USDC만으로는 예치 상품이 하나다. 같은 체인·같은 담보(Base USDC)에서 다른 수익률을 보여 주고, 넣기·빼기 실행은 기존 Kernel과 USDC Paymaster를 그대로 써야 한다.

## 결정

- 두 번째 예치 상품은 Base의 Steakhouse Prime USDC다. Morpho Vault V2이며 ERC-4626이다(`0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9`).
- 실행 계정은 Kernel이고, 가스는 Aave와 같이 Pimlico ERC-20 Paymaster가 USDC로 정산한다([0002](0002-pimlico-bundler-and-erc20-paymaster.md)).
- 넣기(`depositMorphoUsdc`)는 `approve`와 `deposit`을 하나의 UserOperation으로 묶는다. 빼기(`withdrawMorphoUsdc`)는 `withdraw` 한 호출이다.
- 예치 잔액은 브라우저가 볼트 지분 `balanceOf`와 `convertToAssets`로 읽는다. APY와 포지션 히스토리는 `api.morpho.org` GraphQL에서 가져온다.
- 거래 기록은 `/api/transactions/morpho`다. 결제 비밀번호는 넣기 `supply`, 빼기 `redeem`을 그대로 쓴다([0003](0003-server-checked-payment-pin.md)).
- 수익률이 높은 쪽을 자동으로 고르지 않는다. 사용자는 Aave와 Morpho 중 화면에서 고른다.

## 검토한 대안

- **Aave만 유지**: 연동이 단순하지만 상품 비교가 없다.
- **여러 프로토콜을 이자로 자동 라우팅**: 범위가 크고, 지금 화면은 사용자가 상품을 고르는 구조다.
- **Morpho Blue 마켓에 직접 공급**: 담보·청산 파라미터를 앱이 골라야 한다. Vault V2는 그 선택을 볼트에 맡긴다.

## 결과

- 장점: Aave와 같은 서명·가스 흐름으로 두 번째 USDC 예치가 가능하다.
- 단점: 볼트 전략·유동성·일시정지는 Steakhouse Prime USDC에 묶인다. Morpho API가 멈추면 APY와 차트만 빠지고 넣기·빼기는 된다.
- 결과: 볼트에서 빼 돌아온 USDC는 Aave 인출과 같이 입금으로 기록하지 않는다([0005](0005-deposit-detection-webhook-and-cron.md)).
