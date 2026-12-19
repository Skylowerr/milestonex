import assert from "node:assert/strict";
import { test } from "node:test";
import { SIMULATED_HISTORY } from "../src/lib/simulatedHistory.ts";

const MAX_D29_DEMO_WEI = 200_000_000_000_000_000n; // 0.2 MON

test("simulated investor history entries are labeled, bounded by D29, and conserve value", () => {
  assert.ok(SIMULATED_HISTORY.length >= 8, "should contain at least 8 scenarios for infinite scroll");
  assert.equal(new Set(SIMULATED_HISTORY.map((x) => x.id)).size, SIMULATED_HISTORY.length);

  for (const entry of SIMULATED_HISTORY) {
    assert.equal(entry.simulated, true);
    assert.ok(entry.totalWei > 0n && entry.totalWei <= MAX_D29_DEMO_WEI, `${entry.id} exceeds D29 cap`);
    assert.equal(
      entry.paidWei + entry.refundedWei + entry.feeWei + entry.lockedWei,
      entry.totalWei,
      `${entry.id} does not conserve MON`,
    );
    assert.ok(entry.vestedUnits >= 0 && entry.vestedUnits <= entry.agreedUnits, `${entry.id} invalid rights`);
    assert.equal(
      BigInt(entry.vestedUnits),
      (BigInt(entry.agreedUnits) * entry.paidWei) / entry.totalWei,
      `${entry.id} rights must follow paid fraction`,
    );
  }
});

test("D45 exit fee rates match protected exemptions and 3-phase voluntary schedule", () => {
  for (const entry of SIMULATED_HISTORY) {
    if (entry.outcome === "voluntary_exit") {
      const expectedBps = 500 - Math.floor((400 * entry.phaseIndex) / (entry.phaseCount - 1));
      assert.equal(entry.feeBps, expectedBps, `${entry.id} unexpected D45 bps`);
      const uncommitted = entry.totalWei - entry.paidWei;
      const expectedFee = (uncommitted * BigInt(expectedBps)) / 10000n;
      assert.equal(entry.feeWei, expectedFee, `${entry.id} unexpected D45 fee wei`);
      assert.equal(entry.refundedWei, uncommitted - expectedFee, `${entry.id} unexpected D45 refund wei`);
    } else {
      assert.equal(entry.feeBps, 0, `${entry.id} protected/non-voluntary must have 0 bps`);
      assert.equal(entry.feeWei, 0n, `${entry.id} protected/non-voluntary must have 0 fee`);
    }
  }
});
