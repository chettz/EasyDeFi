"use client";

import { useEffect, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import type { TransactionListItem } from "@/features/transactions/types";

const HOME_TX_LIMIT = 4;

export function useRecentTransactions() {
  const { authenticated, getAccessToken } = usePrivy();
  const [transactions, setTransactions] = useState<TransactionListItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!authenticated) {
      setTransactions([]);
      setFailed(false);
      return;
    }
    let cancelled = false;

    async function load() {
      try {
        const token = await getAccessToken();
        if (!token) throw new Error("Privy access token was not returned.");
        const response = await fetch("/api/transactions", {
          headers: { authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error(`Transaction request failed: ${response.status}`);
        const body = (await response.json()) as { transactions: TransactionListItem[] };
        if (!cancelled) {
          setTransactions(body.transactions.slice(0, HOME_TX_LIMIT));
          setFailed(false);
        }
      } catch (cause) {
        console.error(cause);
        if (!cancelled) {
          setTransactions([]);
          setFailed(true);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [authenticated, getAccessToken]);

  return {
    transactions: transactions ?? [],
    loading: authenticated && transactions === null,
    failed,
  };
}
