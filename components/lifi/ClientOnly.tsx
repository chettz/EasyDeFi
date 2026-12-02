"use client";

import { useSyncExternalStore, type PropsWithChildren, type ReactNode } from "react";

function subscribe() {
  return () => {};
}

function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

type ClientOnlyProps = PropsWithChildren<{
  fallback?: ReactNode;
}>;

/** Next SSR에서 LI.FI Widget 등 클라이언트 전용 트리를 안전하게 렌더 */
export function ClientOnly({ children, fallback = null }: ClientOnlyProps) {
  const hydrated = useHydrated();
  return hydrated ? children : fallback;
}
