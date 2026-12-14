"use client";

import { useState } from "react";
import { createPortal } from "react-dom";

const EXPLAINS = {
  aave: {
    "풀에 들어간 금액": "이 풀에 사람들이 넣어 둔 USDC 전체예요.",
    "지금 꺼낼 수 있는 금액": "빌려 가지 않고 풀에 남아 있어, 지금 바로 꺼낼 수 있는 USDC예요.",
    "빌려 간 비율":
      "풀에 들어간 금액 중 다른 사람이 빌려 간 비율이에요. 비율이 높으면 바로 꺼낼 수 있는 금액이 줄어들 수 있어요.",
    "연 수익률": "최근 이자로 계산한 예상 연 수익률이에요. 빌리는 사람이 내는 이자에 따라 계속 달라져요.",
    "받는 토큰": "USDC를 넣으면 받는 Aave 예치 토큰이에요. 이 토큰 수량이 늘면서 이자가 반영돼요.",
  },
  morpho: {
    "볼트에 들어간 금액": "이 볼트에 사람들이 넣어 둔 USDC 전체예요.",
    "지금 꺼낼 수 있는 금액": "지금 바로 꺼낼 수 있도록 볼트에 남아 있는 USDC예요.",
    "빌려 간 비율":
      "볼트에 들어간 금액 중 대출 시장에 나가 있는 비율이에요. 비율이 높으면 바로 꺼낼 수 있는 금액이 줄어들 수 있어요.",
    "연 수익률": "최근 이자로 계산한 예상 연 수익률이에요. 시장 상황에 따라 달라져요.",
    "받는 토큰": "USDC를 넣으면 받는 Morpho 예치 토큰이에요. 이 토큰 가치가 오르면서 이자가 반영돼요.",
  },
} as const;

type Product = keyof typeof EXPLAINS;

export function MetricHelp({ product, label }: { product: Product; label: string }) {
  const [open, setOpen] = useState(false);
  const copy = EXPLAINS[product][label as keyof (typeof EXPLAINS)[Product]];
  const shell = open && typeof document !== "undefined" ? document.querySelector(".wallet-shell") : null;

  return (
    <>
      <button type="button" className="earn-detail-help" aria-label={`${label} 설명`} onClick={() => setOpen(true)}>
        ?
      </button>
      {shell && copy
        ? createPortal(
            <div className="earn-explain-backdrop" onClick={() => setOpen(false)}>
              <div
                className="earn-explain-sheet"
                role="dialog"
                aria-modal="true"
                aria-labelledby="earn-explain-title"
                onClick={(event) => event.stopPropagation()}
              >
                <span className="earn-explain-handle" aria-hidden="true" />
                <h2 id="earn-explain-title">{label}</h2>
                <p>{copy}</p>
                <button type="button" className="earn-explain-close" onClick={() => setOpen(false)}>
                  닫기
                </button>
              </div>
            </div>,
            shell,
          )
        : null}
    </>
  );
}
