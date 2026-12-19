"use client";
import { useRef, useState } from "react";
import { formatEther, type Abi, type Address, type Hash } from "viem";
import { usePublicClient } from "wagmi";
import { explainError } from "@/lib/errors";
import { useTx } from "@/lib/tx";
import type { Stage } from "./SignSheet";
import type { useActivity } from "./useActivity";

export type SignRequest = {
  label: string;
  functionName: string;
  args?: readonly unknown[];
  value?: bigint;
  /** One sentence: what the user should do after this tx confirms. */
  next: string;
};

/**
 * Drives SignSheet for a contract call: estimate the fee the same way useTx sets gas
 * (estimate × 1.15 × gas price), then send with a manual wallet signature and log the
 * tx (signing → pending → success | failed) to the activity list.
 */
export function useSign({
  contract,
  abi,
  account,
  activity,
  onDone,
}: {
  contract: Address;
  abi: Abi;
  account?: Address;
  activity: ReturnType<typeof useActivity>;
  onDone: () => Promise<unknown>;
}) {
  const rpc = usePublicClient({ chainId: 10143 });
  const tx = useTx();
  const [req, setReq] = useState<SignRequest | null>(null);
  const [fee, setFee] = useState<bigint | null | undefined>();
  const [feeError, setFeeError] = useState<string>();
  const [stage, setStage] = useState<Stage>("review");
  const [error, setError] = useState<string>();
  const [hash, setHash] = useState<Hash>();
  const token = useRef(0);

  function open(r: SignRequest) {
    if (!account || !rpc) return;
    const t = ++token.current;
    setReq(r);
    setStage("review");
    setFee(undefined);
    setFeeError(undefined);
    setError(undefined);
    setHash(undefined);
    const call = { address: contract, abi, functionName: r.functionName, args: r.args, value: r.value, account };
    Promise.all([
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rpc.estimateContractGas(call as any),
      rpc.getGasPrice(),
    ])
      .then(([gas, price]) => t === token.current && setFee(((gas * 115n) / 100n) * price))
      .catch((e) => {
        if (t !== token.current) return;
        setFee(null);
        setFeeError(explainError(e));
      });
  }

  async function confirm() {
    if (!req || !account || tx.pending) return;
    const id = activity.add({ label: req.label, value: req.value ? formatEther(req.value) : undefined });
    setStage("signing");
    setError(undefined);
    try {
      await tx.send({
        address: contract,
        abi,
        account,
        label: req.label,
        functionName: req.functionName,
        args: req.args,
        value: req.value,
        onHash: (h) => {
          setHash(h);
          setStage("pending");
          activity.update(id, { hash: h, status: "pending" });
        },
      });
      setStage("success");
      activity.update(id, { status: "success" });
      await onDone();
    } catch (e) {
      const msg = explainError(e);
      setStage("failed");
      setError(msg);
      activity.update(id, { status: "failed", error: msg.slice(0, 120) });
    }
  }

  const close = () => {
    token.current++;
    setReq(null);
  };

  return { req, open, close, confirm, fee, feeError, stage, error, hash, busy: tx.pending };
}
