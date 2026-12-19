import { isAddress, parseEther, zeroAddress, type Address } from "viem";

export interface PhaseInput {
  targetEth: string;
  minimumEth: string;
  /** Hours after `fundingDeadline` for this phase's submit deadline */
  submitAfterFundingHours: number;
}

export interface CreateProjectInput {
  name: string;
  founder: Address;
  reporter?: string;
  /** Chain block timestamp (unix seconds) */
  nowTimestamp: bigint;
  fundingHours: number;
  reviewWindowSeconds: number;
  phases: PhaseInput[];
}

export interface BuiltPhaseConfig {
  target: bigint;
  minimum: bigint;
  submitDeadline: bigint;
}

export interface BuiltProjectConfig {
  name: string;
  founder: Address;
  reporter: Address;
  fundingDeadline: bigint;
  reviewWindow: bigint;
  phases: BuiltPhaseConfig[];
}

export type BuildProjectResult =
  | { ok: true; config: BuiltProjectConfig; totalTargetWei: bigint }
  | { ok: false; error: string };

const HOUR = 3600n;

function safeParsePositiveEth(raw: string): bigint | null {
  const clean = raw.trim().replace(",", ".");
  if (!clean || !/^\d+(\.\d{1,18})?$/.test(clean)) return null;
  try {
    const v = parseEther(clean);
    return v > 0n ? v : null;
  } catch {
    return null;
  }
}

/** Formats wei cleanly as a plain decimal string (up to 6 decimal places, no locale commas). */
export function presetPhases(totalTargetEth: string): PhaseInput[] {
  const total = safeParsePositiveEth(totalTargetEth) ?? 100_000_000_000_000_000n; // 0.1 MON fallback
  // D46 split: 20% / 40% / 40%, 60% minimum approval value per phase.
  const t0 = (total * 20n) / 100n;
  const t1 = (total * 40n) / 100n;
  const t2 = total - t0 - t1;
  const targets = [t0, t1, t2];
  const hoursAfterFunding = [1, 3, 5]; // +25/+27/+29h for 24h funding; +3/+5/+7h for 2h funding
  const fmt = (wei: bigint) => {
    const whole = wei / 10n ** 18n;
    const frac = (wei % 10n ** 18n).toString().padStart(18, "0").slice(0, 6).replace(/0+$/, "");
    return frac ? `${whole}.${frac}` : `${whole}`;
  };
  return targets.map((t, idx) => ({
    targetEth: fmt(t),
    minimumEth: fmt((t * 60n) / 100n),
    submitAfterFundingHours: hoursAfterFunding[idx],
  }));
}

/**
 * Builds and validates a `MilestoneEscrow.Config` matching every constructor invariant
 * in `contracts/src/MilestoneEscrow.sol` before wallet simulation.
 */
export function buildProjectConfig(input: CreateProjectInput): BuildProjectResult {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 64) {
    return { ok: false, error: "Proje adı 2–64 karakter arasında olmalı." };
  }

  if (!isAddress(input.founder) || input.founder === zeroAddress) {
    return { ok: false, error: "Geçerli bir kurucu cüzdan adresi gerekli." };
  }

  const rawReporter = (input.reporter ?? "").trim();
  let reporter: Address = zeroAddress;
  if (rawReporter) {
    if (!isAddress(rawReporter)) {
      return { ok: false, error: "AI rapor adresi geçerli bir 0x adresi olmalı (veya boş bırak)." };
    }
    if (rawReporter.toLowerCase() === input.founder.toLowerCase()) {
      return { ok: false, error: "AI rapor adresi kurucu cüzdanıyla aynı olamaz (veya boş bırak)." };
    }
    reporter = rawReporter;
  }

  if (!Number.isFinite(input.fundingHours) || input.fundingHours <= 0) {
    return { ok: false, error: "Fonlama süresi pozitif bir saat değeri olmalı." };
  }

  if (!Number.isFinite(input.reviewWindowSeconds) || input.reviewWindowSeconds < 60) {
    return { ok: false, error: "İnceleme süresi en az 60 saniye olmalı." };
  }

  if (input.phases.length < 1 || input.phases.length > 5) {
    return { ok: false, error: "En az 1, en fazla 5 aşama tanımlanmalı." };
  }

  const fundingDeadline = input.nowTimestamp + BigInt(Math.round(input.fundingHours)) * HOUR;
  if (fundingDeadline <= input.nowTimestamp) {
    return { ok: false, error: "Fonlama bitiş tarihi gelecekte olmalı." };
  }

  const reviewWindow = BigInt(Math.round(input.reviewWindowSeconds));
  const phases: BuiltPhaseConfig[] = [];
  let previous = fundingDeadline;
  let totalTargetWei = 0n;

  for (let i = 0; i < input.phases.length; i++) {
    const p = input.phases[i];
    const target = safeParsePositiveEth(p.targetEth);
    const minimum = safeParsePositiveEth(p.minimumEth);
    if (!target) return { ok: false, error: `Aşama ${i + 1} hedef tutarı 0'dan büyük olmalı.` };
    if (!minimum) return { ok: false, error: `Aşama ${i + 1} minimum eşiği 0'dan büyük olmalı.` };
    if (minimum > target) {
      return { ok: false, error: `Aşama ${i + 1} minimum eşiği hedeften büyük olamaz.` };
    }
    if (!Number.isFinite(p.submitAfterFundingHours) || p.submitAfterFundingHours <= 0) {
      return { ok: false, error: `Aşama ${i + 1} teslim süresi geçersiz.` };
    }
    const submitDeadline = fundingDeadline + BigInt(Math.round(p.submitAfterFundingHours)) * HOUR;
    if (submitDeadline <= previous) {
      return {
        ok: false,
        error: `Aşama ${i + 1} teslim tarihi, önceki aşama ve inceleme süresinden sonra olmalı.`,
      };
    }
    previous = submitDeadline + reviewWindow;
    totalTargetWei += target;
    phases.push({ target, minimum, submitDeadline });
  }

  return {
    ok: true,
    config: {
      name,
      founder: input.founder,
      reporter,
      fundingDeadline,
      reviewWindow,
      phases,
    },
    totalTargetWei,
  };
}
