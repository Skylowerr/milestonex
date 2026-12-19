"use client";
import { useState } from "react";
import { useConfig } from "wagmi";
import { getPublicClient, simulateContract, waitForTransactionReceipt, writeContract } from "wagmi/actions";
import type { Abi, Address, Hash } from "viem";

/**
 * Monad charges the full GAS LIMIT, not gas used. So we estimate and add a small margin
 * (+15%) instead of letting wallets set a huge default.
 * Also: on Monad an account's 2nd tx within ~3 blocks (~0.9 s) may be excluded (reserve
 * balance rule) — always await the receipt before sending the next tx from the same wallet.
 */
export function useTx() {
  const config = useConfig();
  const [pending, setPending] = useState(false);
  const [hash, setHash] = useState<Hash>();
  const [error, setError] = useState<string>();
  const [ms, setMs] = useState<number>();

  async function send(args: {
    address: Address;
    abi: Abi;
    functionName: string;
    args?: readonly unknown[];
    account: Address;
  }) {
    setPending(true);
    setError(undefined);
    setHash(undefined);
    try {
      // Simulate first: surfaces custom-error reverts before the wallet prompt.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { request } = await simulateContract(config, args as any);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const est = await getPublicClient(config)!.estimateContractGas(args as any);
      const t0 = performance.now();
      const h = await writeContract(config, { ...request, gas: (est * 115n) / 100n });
      setHash(h);
      const receipt = await waitForTransactionReceipt(config, { hash: h });
      setMs(Math.round(performance.now() - t0)); // local submit→receipt, NOT protocol finality
      if (receipt.status !== "success") throw new Error("Transaction reverted");
      return receipt;
    } catch (e) {
      const msg = e instanceof Error ? (e as { shortMessage?: string }).shortMessage ?? e.message : String(e);
      setError(msg);
      throw e;
    } finally {
      setPending(false);
    }
  }

  return { send, pending, hash, error, ms };
}
