"use client";
import { useCallback, useEffect, useState } from "react";
import type { Hash } from "viem";
import { usePublicClient } from "wagmi";

export type ActivityStatus = "signing" | "pending" | "success" | "failed";
export type Activity = {
  id: string;
  label: string;
  /** MON sent with the tx, as a display string (e.g. "0.01"). */
  value?: string;
  hash?: Hash;
  status: ActivityStatus;
  error?: string;
  at: number;
};

/**
 * This browser's transaction log for one wallet + scope, kept in localStorage so a reload
 * still shows what was pending, confirmed or failed. Display only: the chain stays the
 * source of truth for balances and state.
 */
export function useActivity(scope: string, address?: string) {
  const key = address ? `mx-activity-${scope}-${address.toLowerCase()}` : undefined;
  const rpc = usePublicClient({ chainId: 10143 });
  const [items, setItems] = useState<Activity[]>([]);

  useEffect(() => {
    if (!key) return setItems([]);
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "[]") as Activity[];
      // A tab closed mid-signature never got a hash: mark it failed rather than pending forever.
      setItems(saved.map((a) => (a.status === "signing" ? { ...a, status: "failed", error: "İmza tamamlanmadı." } : a)));
    } catch {
      setItems([]);
    }
  }, [key]);

  // Pending txs from an earlier visit: settle them from the receipt, if the chain has one.
  useEffect(() => {
    if (!key || !rpc) return;
    let live = true;
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "[]") as Activity[];
      saved
        .filter((a) => a.status === "pending" && a.hash)
        .forEach((a) =>
          rpc
            .getTransactionReceipt({ hash: a.hash! })
            .then((r) => {
              if (!live) return;
              const status: ActivityStatus = r.status === "success" ? "success" : "failed";
              setItems((list) => {
                const next = list.map((x) => (x.id === a.id ? { ...x, status, error: status === "failed" ? "İşlem zincirde geri alındı." : undefined } : x));
                localStorage.setItem(key, JSON.stringify(next));
                return next;
              });
            })
            .catch(() => {}),
        );
    } catch {}
    return () => {
      live = false;
    };
  }, [key, rpc]);

  const write = useCallback(
    (fn: (list: Activity[]) => Activity[]) =>
      setItems((list) => {
        const next = fn(list).slice(0, 20);
        if (key) localStorage.setItem(key, JSON.stringify(next));
        return next;
      }),
    [key],
  );

  const add = useCallback(
    (a: Omit<Activity, "id" | "at" | "status">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      write((list) => [{ ...a, id, at: Date.now(), status: "signing" }, ...list]);
      return id;
    },
    [write],
  );

  const update = useCallback(
    (id: string, patch: Partial<Activity>) => write((list) => list.map((a) => (a.id === id ? { ...a, ...patch } : a))),
    [write],
  );

  return { items, add, update };
}
