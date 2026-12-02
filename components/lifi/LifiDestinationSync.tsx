"use client";

import { useWidgetEvents, WidgetEvent, type FormFieldChanged } from "@lifi/widget";
import { useEffect } from "react";

type LifiDestinationSyncProps = {
  onDestinationChange?: (next: { toChainId?: number; toToken?: string }) => void;
};

/** Widget 폼의 도착 체인·토큰 변경을 상위에 전달 (D5) */
export function LifiDestinationSync({ onDestinationChange }: LifiDestinationSyncProps) {
  const widgetEvents = useWidgetEvents();

  useEffect(() => {
    if (!onDestinationChange) return;

    const onField = (change?: FormFieldChanged) => {
      if (!change) return;
      if (change.fieldName === "toChain" && typeof change.newValue === "number") {
        onDestinationChange({ toChainId: change.newValue });
      }
      if (change.fieldName === "toToken" && typeof change.newValue === "string") {
        onDestinationChange({ toToken: change.newValue });
      }
    };

    widgetEvents.on(WidgetEvent.FormFieldChanged, onField);
    return () => {
      widgetEvents.off(WidgetEvent.FormFieldChanged, onField);
    };
  }, [onDestinationChange, widgetEvents]);

  return null;
}
