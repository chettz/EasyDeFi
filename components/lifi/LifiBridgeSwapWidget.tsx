"use client";

import { ChainType, LiFiWidget, WidgetSkeleton } from "@lifi/widget";
import { useCallback, useMemo, useRef } from "react";
import {
  PaymentPinCancelled,
  PaymentPinLocked,
  PaymentPinNotConfigured,
  usePaymentPin,
} from "@/features/payment-pin/PaymentPinProvider";
import { buildLifiWidgetConfig } from "@/lib/lifi/widget-config";
import { ClientOnly } from "./ClientOnly";
import { LifiDestinationSync } from "./LifiDestinationSync";
import { LifiExecutionStatus } from "./LifiExecutionStatus";
import { LifiSuppressScaWarning } from "./LifiSuppressScaWarning";

type LifiBridgeSwapWidgetProps = {
  toAddress?: string;
  toAddressName?: string;
  toAddressChainType?: ChainType;
  /** PIN 게이트 실패 메시지를 상위에 전달 */
  onPinError?: (message: string) => void;
  /** 거래내역·status 폴링용 Privy access token */
  getAccessToken?: () => Promise<string | null>;
  depositHref?: string;
  onDestinationChange?: (next: {
    fromChainId?: number;
    toChainId?: number;
    toToken?: string;
  }) => void;
};

const PIN_SESSION_MS = 55_000;

export function LifiBridgeSwapWidget({
  toAddress,
  toAddressName,
  toAddressChainType,
  onPinError,
  getAccessToken,
  depositHref,
  onDestinationChange,
}: LifiBridgeSwapWidgetProps) {
  const { requireGrant, locked: pinLocked } = usePaymentPin();
  const pinOkUntil = useRef(0);
  const pinInFlight = useRef<Promise<void> | null>(null);

  const beforeTransaction = useCallback(async () => {
    if (pinLocked) {
      const message = "결제 비밀번호가 잠겼습니다.";
      onPinError?.(message);
      throw new PaymentPinLocked();
    }
    if (Date.now() < pinOkUntil.current) return;
    if (pinInFlight.current) {
      await pinInFlight.current;
      return;
    }

    const run = (async () => {
      try {
        await requireGrant("bridge_swap");
        pinOkUntil.current = Date.now() + PIN_SESSION_MS;
        onPinError?.("");
      } catch (cause) {
        if (cause instanceof PaymentPinCancelled) {
          onPinError?.("결제 비밀번호 입력을 취소했습니다.");
        } else if (cause instanceof PaymentPinLocked) {
          onPinError?.("결제 비밀번호가 잠겼습니다.");
        } else if (cause instanceof PaymentPinNotConfigured) {
          onPinError?.("내 지갑에서 결제 비밀번호를 먼저 설정해 주세요.");
        } else if (cause instanceof Error && cause.message === "Payment PIN is already open.") {
          onPinError?.("결제 비밀번호 창이 이미 열려 있습니다.");
        } else {
          onPinError?.("결제 비밀번호를 확인하지 못했습니다.");
        }
        throw cause;
      } finally {
        pinInFlight.current = null;
      }
    })();

    pinInFlight.current = run;
    await run;
  }, [onPinError, pinLocked, requireGrant]);

  const config = useMemo(
    () =>
      buildLifiWidgetConfig({
        toAddress,
        toAddressName,
        toAddressChainType,
        beforeTransaction,
      }),
    [toAddress, toAddressName, toAddressChainType, beforeTransaction],
  );

  return (
    <ClientOnly fallback={<WidgetSkeleton config={config} />}>
      <div className="lifi-widget-embed">
        <LifiDestinationSync onDestinationChange={onDestinationChange} />
        <LifiSuppressScaWarning />
        <LifiExecutionStatus getAccessToken={getAccessToken} depositHref={depositHref} />
        <LiFiWidget integrator={config.integrator} config={config} />
      </div>
    </ClientOnly>
  );
}
