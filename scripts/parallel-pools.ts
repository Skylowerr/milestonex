import "dotenv/config";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createPublicClient,
  createWalletClient,
  decodeEventLog,
  fallback,
  formatEther,
  http,
  keccak256,
  parseEther,
  stringToHex,
  zeroAddress,
  type Abi,
  type Address,
  type Chain,
  type Hash,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { MilestoneEscrowAbi } from "../apps/web/src/abi/v1/MilestoneEscrow.ts";
import { ProjectFactoryAbi } from "../apps/web/src/abi/v1/ProjectFactory.ts";

const MONAD_TESTNET_CHAIN_ID = 10143;
const DEFAULT_RPC_URL = "https://testnet-rpc.monad.xyz";
const FALLBACK_RPC_URLS = [
  "https://monad-testnet.drpc.org",
  "https://testnet-rpc.monad.xyz",
  "https://rpc-testnet.monadinfra.com",
];
const EXPLORER_TX_BASE = "https://testnet.monadvision.com/tx/";

interface ParallelRow {
  round: number;
  campaignLabel: "A" | "B";
  campaignAddress: Address;
  action: string;
  walletLabel: string;
  walletAddress: Address;
  txHash: Hash;
  blockNumber: bigint;
  transactionIndex: number;
  gasEstimate: bigint;
  gasLimitSent: bigint;
  gasUsed: bigint;
  feePaidLimitWei: bigint;
  submitToReceiptMs: number;
}

interface PreparedTx {
  round: number;
  campaignLabel: "A" | "B";
  campaignAddress: Address;
  action: string;
  walletLabel: string;
  walletAddress: Address;
  client: ReturnType<typeof createWalletClient>;
  gasEstimate: bigint;
  gasLimitSent: bigint;
  functionName: "fund" | "approve";
  args: readonly unknown[];
  value: bigint;
}

function printHelp() {
  console.log(`
MilestoneX v1 Native-MON Parallel Pools Evidence Script (#13 [B2])
Targets the selected v1 contracts (PR #34, apps/web/src/abi/v1).
Sends concurrent independent native-MON fund() and/or approve(phase) transactions from
multiple distinct wallets to two independent campaign escrows A and B (strictly ONE
in-flight tx per wallet to respect Monad's reserve-balance rule).

Usage:
  cd scripts
  npm run measure:parallel                    # uses DEMO_A_ADDRESS & DEMO_B_ADDRESS
  npm run measure:parallel -- --create-fresh  # creates 2 isolated bench escrows via FACTORY_ADDRESS
                                              # and runs BOTH concurrent fund() and approve(0) rounds
  npm run measure:parallel -- --mode=fund
  npm run measure:parallel -- --mode=approve

Environment variables:
  RPC_URL                Monad testnet RPC (default: ${DEFAULT_RPC_URL})
  FACTORY_ADDRESS        Deployed v1 ProjectFactory address (required for --create-fresh)
  DEMO_A_ADDRESS         Campaign A v1 escrow address (used unless --create-fresh)
  DEMO_B_ADDRESS         Campaign B v1 escrow address (used unless --create-fresh)
  FOUNDER_PRIVATE_KEY    Founder key (required for --create-fresh or Funding prep)
  PARALLEL_WALLET_KEYS   Comma-separated 0x... private keys (2+ distinct wallets;
                         defaults to BACKER1_PRIVATE_KEY,BACKER2_PRIVATE_KEY)
  PARALLEL_FUND_MON      Native MON per wallet offer/fund (default: 0.006)
  GAS_MARGIN_BPS         Gas limit multiplier in bps (default: 11500 = 1.15x)
  MAX_TOTAL_MON          Hard cap on total gas MON for the burst(s) (default: 0.25)
  RESERVE_COOLDOWN_MS    Cooldown after prep txs before burst (default: 1500)

Outputs:
  docs/measurements/parallel.md   Honest Markdown report (+ same-block chart only if observed)
  docs/measurements/parallel.csv  Raw CSV log
`);
}

function requireEnv(name: string): string {
  const val = process.env[name]?.trim();
  if (!val || /^0x0+$/.test(val)) {
    throw new Error(`Missing or placeholder env var: ${name}. Copy scripts/.env.example to scripts/.env and fill it.`);
  }
  return val;
}

function getGitCommit(): string {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function formatMon(wei: bigint): string {
  const num = Number(formatEther(wei));
  if (num === 0) return "0";
  return num < 0.000001 ? num.toExponential(3) : num.toFixed(6);
}

function parseModeArg(): "auto" | "fund" | "approve" {
  const flag = process.argv.find((a) => a.startsWith("--mode="));
  if (!flag) return "auto";
  const val = flag.split("=")[1];
  if (val === "auto" || val === "fund" || val === "approve") return val;
  throw new Error(`Invalid --mode=${val}. Use auto, fund, or approve.`);
}

async function main() {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    printHelp();
    return;
  }

  const createFresh = process.argv.includes("--create-fresh");
  const modeArg = parseModeArg();
  const rpcUrl = process.env.RPC_URL?.trim() || DEFAULT_RPC_URL;
  const marginBps = BigInt(process.env.GAS_MARGIN_BPS?.trim() || "11500");
  const maxTotalMonStr = process.env.MAX_TOTAL_MON?.trim() || "0.25";
  const maxTotalMonWei = parseEther(maxTotalMonStr);
  const reserveCooldownMs = Number(process.env.RESERVE_COOLDOWN_MS?.trim() || "1500");
  const fundMonStr = process.env.PARALLEL_FUND_MON?.trim() || "0.006";
  const fundTotalWei = parseEther(fundMonStr);

  const rawKeys = process.env.PARALLEL_WALLET_KEYS?.trim()
    ? process.env.PARALLEL_WALLET_KEYS.split(",").map((k) => k.trim()).filter(Boolean)
    : [requireEnv("BACKER1_PRIVATE_KEY"), requireEnv("BACKER2_PRIVATE_KEY")];

  if (rawKeys.length < 2) {
    throw new Error("At least 2 distinct wallets are required (1 in-flight tx per wallet).");
  }

  const accounts = rawKeys.map((k) => privateKeyToAccount(k as Hex));
  const uniqueAddrs = new Set(accounts.map((a) => a.address.toLowerCase()));
  if (uniqueAddrs.size !== accounts.length) {
    throw new Error("All PARALLEL_WALLET_KEYS must be distinct wallets (Monad reserve-balance rule: 1 tx per wallet).");
  }

  const founderKeyRaw = process.env.FOUNDER_PRIVATE_KEY?.trim();
  const founderAccount =
    founderKeyRaw && !/^0x0+$/.test(founderKeyRaw) ? privateKeyToAccount(founderKeyRaw as Hex) : undefined;

  const rpcUrls = [...new Set([rpcUrl, ...FALLBACK_RPC_URLS])];
  const transport = fallback(rpcUrls.map((u) => http(u, { retryCount: 3, retryDelay: 700 })));

  const probeClient = createPublicClient({ transport });
  const chainId = await probeClient.getChainId();
  if (chainId !== MONAD_TESTNET_CHAIN_ID && process.env.ALLOW_LOCAL !== "1") {
    throw new Error(`Expected Monad testnet (${MONAD_TESTNET_CHAIN_ID}), got chain ID ${chainId}.`);
  }

  const chain: Chain = {
    id: chainId,
    name: chainId === MONAD_TESTNET_CHAIN_ID ? "Monad Testnet" : `Local (${chainId})`,
    nativeCurrency: { name: "MON", symbol: "MON", decimals: 18 },
    rpcUrls: { default: { http: [rpcUrl] } },
  };
  const publicClient = createPublicClient({ chain, transport });

  const walletClients = accounts.map((account) =>
    createWalletClient({ account, chain, transport }),
  );
  const founderClient = founderAccount
    ? createWalletClient({ account: founderAccount, chain, transport })
    : undefined;

  async function sendSeq(params: {
    client: ReturnType<typeof createWalletClient>;
    address: Address;
    abi: Abi;
    functionName: string;
    args?: readonly unknown[];
    value?: bigint;
  }) {
    const acct = params.client.account!;
    const value = params.value ?? 0n;
    const est = await publicClient.estimateContractGas({
      address: params.address,
      abi: params.abi,
      functionName: params.functionName,
      args: params.args,
      value,
      account: acct.address,
    });
    const gas = (est * marginBps) / 10_000n;
    const hash = await params.client.writeContract({
      address: params.address,
      abi: params.abi,
      functionName: params.functionName,
      args: params.args,
      value,
      gas,
      chain,
      account: acct,
    });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") {
      throw new Error(`Prep tx reverted (${params.functionName}): ${hash}`);
    }
    return receipt;
  }

  let demoA: Address;
  let demoB: Address;

  if (createFresh) {
    if (!founderClient || !founderAccount) {
      throw new Error("FOUNDER_PRIVATE_KEY is required for --create-fresh.");
    }
    const factoryAddress = requireEnv("FACTORY_ADDRESS") as Address;
    const latestBlock = await publicClient.getBlock();
    const fundingEnd = latestBlock.timestamp + 3600n;

    async function deployPool(label: string): Promise<Address> {
      const receipt = await sendSeq({
        client: founderClient!,
        address: factoryAddress,
        abi: ProjectFactoryAbi as Abi,
        functionName: "createProject",
        args: [
          {
            name: `Parallel Bench ${label} ${new Date().toISOString().slice(11, 19)}`,
            founder: founderAccount!.address,
            reporter: zeroAddress,
            fundingDeadline: fundingEnd,
            reviewWindow: 60n,
            phases: [
              { target: parseEther("0.002"), minimum: parseEther("0.001"), submitDeadline: fundingEnd + 3600n },
              { target: parseEther("0.002"), minimum: parseEther("0.001"), submitDeadline: fundingEnd + 7200n },
              { target: parseEther("0.002"), minimum: parseEther("0.001"), submitDeadline: fundingEnd + 10800n },
            ],
          },
        ],
      });
      for (const log of receipt.logs) {
        try {
          const decoded = decodeEventLog({ abi: ProjectFactoryAbi, data: log.data, topics: log.topics });
          if (decoded.eventName === "ProjectCreated") {
            return (decoded.args as { escrow: Address }).escrow;
          }
        } catch {
          // ignore
        }
      }
      throw new Error(`ProjectCreated not found for Pool ${label}`);
    }

    console.log(`Connected to chain ${chainId} (${rpcUrl})`);
    console.log(`Deploying 2 isolated bench pools via real Factory (${factoryAddress})...`);
    demoA = await deployPool("A");
    console.log(`[prep] Pool A deployed: ${demoA}`);
    await sleep(reserveCooldownMs);
    demoB = await deployPool("B");
    console.log(`[prep] Pool B deployed: ${demoB}\n`);
    await sleep(reserveCooldownMs);
  } else {
    demoA = requireEnv("DEMO_A_ADDRESS") as Address;
    demoB = requireEnv("DEMO_B_ADDRESS") as Address;
    if (demoA.toLowerCase() === demoB.toLowerCase()) {
      throw new Error("DEMO_A_ADDRESS and DEMO_B_ADDRESS must be two distinct campaign escrows.");
    }
    console.log(`Connected to chain ${chainId} (${rpcUrl})`);
  }

  console.log(`Campaign A: ${demoA}`);
  console.log(`Campaign B: ${demoB}`);
  console.log(`Wallets: ${accounts.length} distinct accounts (1 concurrent tx per wallet) | MAX_TOTAL_MON=${maxTotalMonStr}\n`);

  async function runConcurrentRound(round: number, fnA: "fund" | "approve", fnB: "fund" | "approve"): Promise<ParallelRow[]> {
    const [phaseA, phaseB, gasPrice] = (await Promise.all([
      publicClient.readContract({ address: demoA, abi: MilestoneEscrowAbi, functionName: "currentMilestone" }),
      publicClient.readContract({ address: demoB, abi: MilestoneEscrowAbi, functionName: "currentMilestone" }),
      publicClient.getGasPrice(),
    ])) as [bigint, bigint, bigint];

    // Prepare offers+accepts if running fund round and agreement not yet accepted
    let didPrep = false;
    for (let i = 0; i < accounts.length; i++) {
      const campaignLabel: "A" | "B" = i % 2 === 0 ? "A" : "B";
      const campaignAddress = campaignLabel === "A" ? demoA : demoB;
      const fn = campaignLabel === "A" ? fnA : fnB;
      if (fn !== "fund") continue;

      const ag = (await publicClient.readContract({
        address: campaignAddress,
        abi: MilestoneEscrowAbi,
        functionName: "agreements",
        args: [accounts[i].address],
      })) as readonly [Hex, bigint, bigint, bigint, bigint, bigint, number, boolean, boolean, boolean];

      const [, , , , , , , accepted, funded] = ag;
      if (funded) {
        throw new Error(`wallet-${i + 1} (${accounts[i].address}) already funded Campaign ${campaignLabel}.`);
      }
      if (!accepted) {
        if (!founderClient || !founderAccount) {
          throw new Error(`wallet-${i + 1} has no accepted offer on Campaign ${campaignLabel} and FOUNDER_PRIVATE_KEY is unset.`);
        }
        const [mCount, fundingDeadline] = (await Promise.all([
          publicClient.readContract({ address: campaignAddress, abi: MilestoneEscrowAbi, functionName: "milestoneCount" }),
          publicClient.readContract({ address: campaignAddress, abi: MilestoneEscrowAbi, functionName: "fundingDeadline" }),
        ])) as [bigint, bigint];
        const n = Number(mCount);
        const basePart = fundTotalWei / BigInt(n);
        const parts = Array.from({ length: n }, (_, idx) =>
          idx === n - 1 ? fundTotalWei - basePart * BigInt(n - 1) : basePart,
        );

        await sendSeq({
          client: walletClients[i],
          address: campaignAddress,
          abi: MilestoneEscrowAbi as Abi,
          functionName: "offer",
          args: [parts, 100, fundingDeadline],
        });
        const updatedAg = (await publicClient.readContract({
          address: campaignAddress,
          abi: MilestoneEscrowAbi,
          functionName: "agreements",
          args: [accounts[i].address],
        })) as readonly unknown[];
        const offerId = updatedAg[0] as Hex;

        await sendSeq({
          client: founderClient,
          address: campaignAddress,
          abi: MilestoneEscrowAbi as Abi,
          functionName: "accept",
          args: [accounts[i].address, offerId],
        });
        didPrep = true;
        console.log(`[prep] accepted ${fundMonStr} MON offer for wallet-${i + 1} on Campaign ${campaignLabel}`);
        await sleep(reserveCooldownMs);
      }
    }
    if (didPrep) {
      console.log(`[prep] waiting ${reserveCooldownMs}ms reserve-balance cooldown before Round ${round} burst...\n`);
      await sleep(reserveCooldownMs);
    }

    const prepared: PreparedTx[] = [];
    for (let i = 0; i < accounts.length; i++) {
      const campaignLabel: "A" | "B" = i % 2 === 0 ? "A" : "B";
      const campaignAddress = campaignLabel === "A" ? demoA : demoB;
      const fn = campaignLabel === "A" ? fnA : fnB;
      const account = accounts[i];

      let args: readonly unknown[] = [];
      let value = 0n;
      if (fn === "fund") {
        const ag = (await publicClient.readContract({
          address: campaignAddress,
          abi: MilestoneEscrowAbi,
          functionName: "agreements",
          args: [account.address],
        })) as readonly unknown[];
        value = ag[1] as bigint;
      } else {
        args = [campaignLabel === "A" ? phaseA : phaseB];
      }

      await publicClient.simulateContract({
        address: campaignAddress,
        abi: MilestoneEscrowAbi as Abi,
        functionName: fn,
        args,
        value,
        account: account.address,
      });
      const gasEstimate = await publicClient.estimateContractGas({
        address: campaignAddress,
        abi: MilestoneEscrowAbi as Abi,
        functionName: fn,
        args,
        value,
        account: account.address,
      });
      const gasLimitSent = (gasEstimate * marginBps) / 10_000n;
      const monBalance = await publicClient.getBalance({ address: account.address });
      const maxCost = value + gasLimitSent * gasPrice;
      if (monBalance < maxCost) {
        throw new Error(
          `Insufficient MON on wallet-${i + 1} (${account.address}): have ${formatMon(monBalance)}, need >= ${formatMon(maxCost)}.`,
        );
      }

      prepared.push({
        round,
        campaignLabel,
        campaignAddress,
        action: fn === "fund" ? "fund (native MON)" : `approve (#${args[0]})`,
        walletLabel: `wallet-${i + 1}`,
        walletAddress: account.address,
        client: walletClients[i],
        gasEstimate,
        gasLimitSent,
        functionName: fn,
        args,
        value,
      });
    }

    const totalEstimatedBurstGasWei = prepared.reduce((acc, item) => acc + item.gasLimitSent * gasPrice, 0n);
    if (totalEstimatedBurstGasWei > maxTotalMonWei) {
      throw new Error(
        `Budget guard (MAX_TOTAL_MON=${maxTotalMonStr}): Round ${round} estimated burst gas ${formatMon(totalEstimatedBurstGasWei)} MON exceeds cap.`,
      );
    }

    console.log(`Broadcasting Round ${round} (${prepared.length} concurrent v1 txs across Campaigns A & B)...`);
    const roundRows: ParallelRow[] = await Promise.all(
      prepared.map(async (item) => {
        const t0 = performance.now();
        const txHash = await item.client.writeContract({
          address: item.campaignAddress,
          abi: MilestoneEscrowAbi as Abi,
          functionName: item.functionName,
          args: item.args,
          value: item.value,
          gas: item.gasLimitSent,
          chain,
          account: item.client.account!,
        });
        const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
        const submitToReceiptMs = Math.round(performance.now() - t0);
        if (receipt.status !== "success") {
          throw new Error(`Reverted tx for ${item.walletLabel} on Campaign ${item.campaignLabel}: ${txHash}`);
        }
        const effPrice = receipt.effectiveGasPrice ?? 0n;
        const row: ParallelRow = {
          round: item.round,
          campaignLabel: item.campaignLabel,
          campaignAddress: item.campaignAddress,
          action: item.action,
          walletLabel: item.walletLabel,
          walletAddress: item.walletAddress,
          txHash,
          blockNumber: receipt.blockNumber,
          transactionIndex: receipt.transactionIndex,
          gasEstimate: item.gasEstimate,
          gasLimitSent: item.gasLimitSent,
          gasUsed: receipt.gasUsed,
          feePaidLimitWei: item.gasLimitSent * effPrice,
          submitToReceiptMs,
        };
        console.log(
          `[OK] R${row.round} | Campaign ${row.campaignLabel} | ${row.walletLabel} | ${row.action.padEnd(18)} | block=${row.blockNumber} (idx ${row.transactionIndex}) | ${row.submitToReceiptMs}ms | ${row.txHash}`,
        );
        return row;
      }),
    );
    console.log("");
    return roundRows;
  }

  const rows: ParallelRow[] = [];

  if (createFresh) {
    // Round 1: Concurrent native-MON fund() on Pool A & Pool B
    rows.push(...(await runConcurrentRound(1, "fund", "fund")));

    // Transition Pool A & Pool B: start() -> submitMilestone(#0)
    const uriA = "https://github.com/osmnmlh/milestoneX/commit/9868085";
    const uriB = "https://github.com/osmnmlh/milestoneX/commit/f82a7e6";
    for (const [label, addr, uri] of [
      ["A", demoA, uriA],
      ["B", demoB, uriB],
    ] as const) {
      await sendSeq({ client: founderClient!, address: addr, abi: MilestoneEscrowAbi as Abi, functionName: "start" });
      await sleep(reserveCooldownMs);
      await sendSeq({
        client: founderClient!,
        address: addr,
        abi: MilestoneEscrowAbi as Abi,
        functionName: "submitMilestone",
        args: [keccak256(stringToHex(uri)), uri],
      });
      console.log(`[prep] Pool ${label} moved to Review (#0)`);
      await sleep(reserveCooldownMs);
    }
    console.log("");

    // Round 2: Concurrent approve(0) on Pool A & Pool B
    rows.push(...(await runConcurrentRound(2, "approve", "approve")));

    // Cleanup: stop both bench pools so backers can reclaim remaining native MON if desired
    for (const [label, addr] of [
      ["A", demoA],
      ["B", demoB],
    ] as const) {
      await sendSeq({ client: founderClient!, address: addr, abi: MilestoneEscrowAbi as Abi, functionName: "stop" });
      console.log(`[cleanup] Pool ${label} stopped cleanly`);
      await sleep(reserveCooldownMs);
    }
  } else {
    const [stateA, stateB] = (await Promise.all([
      publicClient.readContract({ address: demoA, abi: MilestoneEscrowAbi, functionName: "state" }),
      publicClient.readContract({ address: demoB, abi: MilestoneEscrowAbi, functionName: "state" }),
    ])) as [number, number];

    const resolveAction = (state: number, label: "A" | "B"): "fund" | "approve" => {
      if (modeArg === "fund") {
        if (state !== 0) throw new Error(`Campaign ${label} is not in Funding state (state=${state}).`);
        return "fund";
      }
      if (modeArg === "approve") {
        if (state !== 2) throw new Error(`Campaign ${label} is not in Review state (state=${state}).`);
        return "approve";
      }
      if (state === 0) return "fund";
      if (state === 2) return "approve";
      throw new Error(`Campaign ${label} is in state=${state}; expected Funding (0) or Review (2).`);
    };

    rows.push(...(await runConcurrentRound(1, resolveAction(stateA, "A"), resolveAction(stateB, "B"))));
  }

  rows.sort((a, b) =>
    a.blockNumber === b.blockNumber
      ? a.transactionIndex - b.transactionIndex
      : a.blockNumber < b.blockNumber
        ? -1
        : 1,
  );

  // Honest same-block analysis
  const byBlock = new Map<bigint, ParallelRow[]>();
  for (const r of rows) {
    const list = byBlock.get(r.blockNumber) ?? [];
    list.push(r);
    byBlock.set(r.blockNumber, list);
  }
  const sharedBlocks = [...byBlock.entries()].filter(([, list]) => {
    const campaigns = new Set(list.map((r) => r.campaignLabel));
    return campaigns.has("A") && campaigns.has("B");
  });

  const blockNums = [...byBlock.keys()].sort((a, b) => (a < b ? -1 : 1));
  const rounds = [...new Set(rows.map((r) => r.round))].sort((a, b) => a - b);

  // Build CSV
  const outDir = resolve(process.cwd(), "..", "docs", "measurements");
  mkdirSync(outDir, { recursive: true });

  const csvHeader = [
    "round",
    "campaign_label",
    "campaign_address",
    "action",
    "wallet_label",
    "wallet_address",
    "block_number",
    "tx_index",
    "gas_estimate",
    "gas_limit_sent",
    "gas_used",
    "fee_paid_limit_mon",
    "submit_to_receipt_ms",
    "tx_hash",
  ].join(",");

  const csvLines = rows.map((r) =>
    [
      r.round.toString(),
      r.campaignLabel,
      r.campaignAddress,
      `"${r.action}"`,
      r.walletLabel,
      r.walletAddress,
      r.blockNumber.toString(),
      r.transactionIndex.toString(),
      r.gasEstimate.toString(),
      r.gasLimitSent.toString(),
      r.gasUsed.toString(),
      formatMon(r.feePaidLimitWei),
      r.submitToReceiptMs.toString(),
      r.txHash,
    ].join(","),
  );
  const csvContent = [csvHeader, ...csvLines].join("\n") + "\n";

  const nowIso = new Date().toISOString();
  const commitHash = getGitCommit();

  const mdRows = rows.map((r) => {
    const shortHash = `${r.txHash.slice(0, 10)}…${r.txHash.slice(-6)}`;
    return `| R${r.round} | Campaign ${r.campaignLabel} | ${r.walletLabel} | ${r.action} | \`${r.blockNumber}\` | ${r.transactionIndex} | ${r.gasUsed.toLocaleString("en-US")} | ${formatMon(r.feePaidLimitWei)} | ${r.submitToReceiptMs} | [${shortHash}](${EXPLORER_TX_BASE}${r.txHash}) |`;
  });

  const roundSummaries = rounds.map((rd) => {
    const rRows = rows.filter((r) => r.round === rd);
    const rBlocks = [...new Set(rRows.map((r) => r.blockNumber))].sort((a, b) => (a < b ? -1 : 1));
    const span = rBlocks.length > 1 ? Number(rBlocks[rBlocks.length - 1] - rBlocks[0]) + 1 : 1;
    const rShared = rBlocks.filter((bn) => {
      const cs = new Set(rRows.filter((r) => r.blockNumber === bn).map((r) => r.campaignLabel));
      return cs.has("A") && cs.has("B");
    });
    return `- **Round ${rd}:** ${rRows.length} concurrent txs across ${rBlocks.length} block(s) (block span: ${span}, shared A+B blocks: **${rShared.length}**)`;
  });

  let blockChartSection: string;
  if (sharedBlocks.length > 0) {
    const lines = blockNums.map((bn) => {
      const items = (byBlock.get(bn) ?? [])
        .map((r) => `[R${r.round} Campaign ${r.campaignLabel}:${r.walletLabel}#${r.transactionIndex}]`)
        .join("  ");
      const marker = sharedBlocks.some(([sb]) => sb === bn) ? "  <-- A & B in SAME block" : "";
      return `Block ${bn}: ${items}${marker}`;
    });
    blockChartSection = `## Observed block landing (independent campaigns in the same block)

Both Campaign A (\`${demoA}\`) and Campaign B (\`${demoB}\`) had independent transactions included in **${sharedBlocks.length} shared block(s)**. Because each campaign deploys its own isolated \`MilestoneEscrow\` + \`ProjectRights\` storage (no global hot mapping), these transactions touch disjoint state slots.

${roundSummaries.join("\n")}

\`\`\`text
${lines.join("\n")}
\`\`\`
`;
  } else {
    const lines = blockNums.map((bn) => {
      const items = (byBlock.get(bn) ?? [])
        .map((r) => `[R${r.round} Campaign ${r.campaignLabel}:${r.walletLabel}#${r.transactionIndex}]`)
        .join("  ");
      return `Block ${bn}: ${items}`;
    });
    blockChartSection = `## Observed block landing

In this run, independent Campaign A and Campaign B transactions landed in separate nearby blocks (e.g. client/RPC broadcast timing across 300 ms Monad blocks) without sharing the exact same block. Reported honestly without fabricating a same-block claim.

${roundSummaries.join("\n")}

\`\`\`text
${lines.join("\n")}
\`\`\`
`;
  }

  const mdContent = `# MilestoneX v1 Native-MON Parallel Pools Evidence (Monad Testnet)

- **Date (UTC):** ${nowIso}
- **Git commit:** \`${commitHash}\`
- **Chain ID:** \`${chainId}\` (Monad testnet)
- **RPC:** \`${rpcUrl}\`
- **ABI:** \`apps/web/src/abi/v1/\` (PR #34 native MON escrow)
- **Campaign A:** \`${demoA}\`
- **Campaign B:** \`${demoB}\`
- **Concurrency model:** ${accounts.length} distinct wallets per round across ${rounds.length} round(s), strictly **1 in-flight tx per wallet** (Monad reserve-balance rule)

> **Honesty notice:**
> - \`Submit→Receipt (ms)\` is local client round-trip latency, **not** protocol finality.
> - We make **no TPS or protocol finality claims** beyond the official Monad documentation (300 ms block time, 600 ms finality per \`docs/MONAD.md\`).
> - Same-block inclusion shows both independent campaign contracts can be processed concurrently with disjoint state; it is not a benchmark of Monad's maximum throughput.

## Transaction log

| Round | Campaign | Wallet | Action | Block | Tx Index | Gas Used | Fee Paid [Limit] (MON) | Submit→Receipt (ms) | Tx Hash |
|---|---|---|---|---:|---:|---:|---:|---:|---|
${mdRows.join("\n")}

${blockChartSection}
## Raw CSV

\`\`\`csv
${csvContent.trimEnd()}
\`\`\`
`;

  const csvPath = resolve(outDir, "parallel.csv");
  const mdPath = resolve(outDir, "parallel.md");
  writeFileSync(csvPath, csvContent, "utf8");
  writeFileSync(mdPath, mdContent, "utf8");

  console.log(`\nSaved parallel-pools report to:`);
  console.log(`  - ${mdPath}`);
  console.log(`  - ${csvPath}`);
  console.log(
    sharedBlocks.length > 0
      ? `Result: Campaign A & B shared ${sharedBlocks.length} block(s)!`
      : `Result: Landed across ${blockNums.length} distinct block(s); no exact same-block overlap in this run.`,
  );
}

main().catch((err) => {
  console.error("Parallel-pools measurement failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
