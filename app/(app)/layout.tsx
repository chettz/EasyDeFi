import { AgentationDev } from "@/components/AgentationDev";
import Providers from "@/providers/providers";

/**
 * Wallet / Privy 스택은 진입 페이지(/)가 아니라 product·lab에만 적용.
 * 라우트 그룹 (app)은 URL에 나타나지 않음 → /product, /lab 유지.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Providers>{children}</Providers>
      <AgentationDev />
    </>
  );
}
