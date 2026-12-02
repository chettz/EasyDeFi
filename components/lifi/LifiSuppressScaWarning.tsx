"use client";

import { useEffect } from "react";

const SCA_WARNING_SNIPPETS = [
  "스마트 컨트랙트 계정",
  "Smart contract account doesn't exist",
  "non-existent smart contract account",
];

/**
 * Kernel 카운터팩추얼 주소는 첫 UserOp 전까지 미배포라 LI.FI SCA 경고가 뜬다.
 * EasyDeFi에서는 의도된 동작이므로 해당 경고 카드만 DOM에서 접는다.
 */
export function LifiSuppressScaWarning() {
  useEffect(() => {
    const root = document.querySelector(".lifi-widget-embed");
    if (!root) return;

    const hide = () => {
      const nodes = root.querySelectorAll("p, span, div, h1, h2, h3, h4, h5, h6");
      for (const node of nodes) {
        const text = node.textContent ?? "";
        if (!SCA_WARNING_SNIPPETS.some((snippet) => text.includes(snippet))) continue;
        let current: HTMLElement | null = node as HTMLElement;
        while (current && current !== root) {
          if (
            current.classList.contains("MuiCollapse-root") ||
            current.getAttribute("severity") === "warning"
          ) {
            current.style.display = "none";
            break;
          }
          current = current.parentElement;
        }
      }
    };

    hide();
    const observer = new MutationObserver(hide);
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, []);

  return null;
}
