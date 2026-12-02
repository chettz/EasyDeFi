"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

type Tab = {
  label: string;
  href?: string;
  icon: string;
  activeIcon?: string;
  /** 바꾸기(브릿지&스왑) 탭 */
  swap?: boolean;
  /** 내 자산 — 입금·출금 하위 화면도 활성 */
  assets?: boolean;
};

const tabs: readonly Tab[] = [
  {
    label: "홈",
    href: "/product",
    icon: "/figma/tab-home.svg",
    activeIcon: "/figma/tab-home-active.svg",
  },
  { label: "예치", href: "/product/earn", icon: "/figma/tab-history.svg", activeIcon: "/figma/tab-earn-active.svg" },
  {
    label: "바꾸기",
    href: "/product/bridge-swap",
    icon: "/figma/tab-transfer-inactive.svg",
    activeIcon: "/figma/tab-deposit.svg",
    swap: true,
  },
  { label: "거래내역", href: "/product/transactions", icon: "/figma/tab-wallet.svg", activeIcon: "/figma/tab-wallet-active.svg" },
  {
    label: "내 자산",
    href: "/product/assets",
    icon: "/figma/tab-transfer.svg",
    activeIcon: "/figma/tab-transfer-active.svg",
    assets: true,
  },
];

function isActive(tab: Tab, pathname: string) {
  if (tab.swap) {
    return pathname === "/product/bridge-swap" || pathname.startsWith("/product/bridge-swap/");
  }
  if (tab.assets) {
    return (
      pathname === "/product/assets" ||
      pathname.startsWith("/product/assets/") ||
      pathname === "/product/deposit" ||
      pathname === "/product/withdraw"
    );
  }
  if (tab.href === "/product/earn") return pathname === "/product/earn" || pathname.startsWith("/product/earn/");
  if (tab.href === "/product/transactions") {
    return pathname === "/product/transactions" || pathname.startsWith("/product/transactions/");
  }
  return tab.href === pathname;
}

export default function BottomTabBar() {
  const pathname = usePathname();
  const index = Math.max(0, tabs.findIndex((tab) => isActive(tab, pathname)));
  const barRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const [highlight, setHighlight] = useState({ x: 0, w: 0 });
  const [popIndex, setPopIndex] = useState(index);

  useEffect(() => {
    setPopIndex(index);
  }, [index]);

  useLayoutEffect(() => {
    const bar = barRef.current;
    const item = itemRefs.current[index];
    if (!bar || !item) return;

    const update = () => {
      setHighlight({ x: item.offsetLeft, w: item.offsetWidth });
    };

    update();
    const frame = requestAnimationFrame(update);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    observer?.observe(bar);
    observer?.observe(item);
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [index, pathname]);

  return (
    <nav
      ref={barRef}
      className="wallet-tabbar"
      aria-label="주요 메뉴"
      style={
        {
          "--hl-x": `${highlight.x}px`,
          "--hl-w": `${highlight.w}px`,
        } as CSSProperties
      }
    >
      {/* Figma progressive background blur: start 0 (top) → end 7 (bottom) */}
      <span className="wallet-tabbar-frost" aria-hidden="true">
        <span className="wallet-tabbar-frost-1" />
        <span className="wallet-tabbar-frost-2" />
        <span className="wallet-tabbar-frost-3" />
        <span className="wallet-tabbar-frost-4" />
      </span>
      <span className="wallet-tabbar-fill" aria-hidden="true" />
      <span className="wallet-tabbar-pill" aria-hidden="true" />
      {tabs.map((tab, tabIndex) => {
        const active = isActive(tab, pathname);
        const content = (
          <>
            <Image
              className={popIndex === tabIndex ? "is-pop" : undefined}
              src={active ? (tab.activeIcon ?? tab.icon) : tab.icon}
              alt=""
              width={22}
              height={22}
              aria-hidden
            />
            <span className="wallet-tab-label">{tab.label}</span>
          </>
        );

        const setRef = (node: HTMLElement | null) => {
          itemRefs.current[tabIndex] = node;
        };

        return tab.href ? (
          <Link
            key={tab.label}
            ref={setRef}
            href={tab.href}
            className="wallet-tab"
            aria-current={active ? "page" : undefined}
          >
            {content}
          </Link>
        ) : (
          <button
            key={tab.label}
            ref={setRef}
            type="button"
            className="wallet-tab"
            aria-label={`${tab.label} (준비 중)`}
            disabled
          >
            {content}
          </button>
        );
      })}
    </nav>
  );
}
