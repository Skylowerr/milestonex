import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeFunctionData, encodeFunctionData, parseAbi, parseEther, zeroAddress } from "viem";
import { buildProjectConfig, presetPhases } from "../src/lib/createProjectConfig.ts";

const FOUNDER = "0x1111111111111111111111111111111111111111";
const REPORTER = "0x2222222222222222222222222222222222222222";
const NOW = 1_766_145_600n;

const factoryAbi = parseAbi([
  "function createProject((string name,address founder,address reporter,uint64 fundingDeadline,uint64 reviewWindow,(uint256 target,uint256 minimum,uint64 submitDeadline)[] phases) c) returns (address escrow)",
]);

test("default 0.1 MON 20/40/40 + 60% min preset round-trips ProjectFactory.createProject", () => {
  const phases = presetPhases("0.1");
  assert.equal(phases.length, 3);
  const res = buildProjectConfig({
    name: "CampusFlow MVP",
    founder: FOUNDER,
    reporter: "",
    nowTimestamp: NOW,
    fundingHours: 24,
    reviewWindowSeconds: 120,
    phases,
  });
  assert.equal(res.ok, true);
  assert.equal(res.totalTargetWei, parseEther("0.1"));
  assert.equal(res.config.reporter, zeroAddress);
  assert.equal(res.config.fundingDeadline, NOW + 24n * 3600n);
  assert.equal(res.config.reviewWindow, 120n);
  assert.equal(res.config.phases[0].target, parseEther("0.02"));
  assert.equal(res.config.phases[0].minimum, parseEther("0.012"));
  assert.equal(res.config.phases[1].target, parseEther("0.04"));
  assert.equal(res.config.phases[1].minimum, parseEther("0.024"));
  assert.equal(res.config.phases[2].target, parseEther("0.04"));
  assert.equal(res.config.phases[2].minimum, parseEther("0.024"));

  const encoded = encodeFunctionData({ abi: factoryAbi, functionName: "createProject", args: [res.config] });
  const decoded = decodeFunctionData({ abi: factoryAbi, data: encoded });
  assert.deepEqual(decoded.args[0], res.config);
});

test("buildProjectConfig enforces MilestoneEscrow constructor invariants", () => {
  const validPhases = presetPhases("0.1");

  const emptyName = buildProjectConfig({
    name: " ",
    founder: FOUNDER,
    nowTimestamp: NOW,
    fundingHours: 2,
    reviewWindowSeconds: 120,
    phases: validPhases,
  });
  assert.equal(emptyName.ok, false);

  const sameReporter = buildProjectConfig({
    name: "Test",
    founder: FOUNDER,
    reporter: FOUNDER,
    nowTimestamp: NOW,
    fundingHours: 2,
    reviewWindowSeconds: 120,
    phases: validPhases,
  });
  assert.equal(sameReporter.ok, false);

  const validReporter = buildProjectConfig({
    name: "Test",
    founder: FOUNDER,
    reporter: REPORTER,
    nowTimestamp: NOW,
    fundingHours: 2,
    reviewWindowSeconds: 120,
    phases: validPhases,
  });
  assert.equal(validReporter.ok, true);
  assert.equal(validReporter.config.reporter, REPORTER);

  const minExceedsTarget = buildProjectConfig({
    name: "Test",
    founder: FOUNDER,
    nowTimestamp: NOW,
    fundingHours: 2,
    reviewWindowSeconds: 120,
    phases: [{ targetEth: "0.02", minimumEth: "0.03", submitAfterFundingHours: 1 }],
  });
  assert.equal(minExceedsTarget.ok, false);

  const nonMonotonic = buildProjectConfig({
    name: "Test",
    founder: FOUNDER,
    nowTimestamp: NOW,
    fundingHours: 2,
    reviewWindowSeconds: 120,
    phases: [
      { targetEth: "0.02", minimumEth: "0.012", submitAfterFundingHours: 2 },
      { targetEth: "0.04", minimumEth: "0.024", submitAfterFundingHours: 2 },
    ],
  });
  assert.equal(nonMonotonic.ok, false);
});
