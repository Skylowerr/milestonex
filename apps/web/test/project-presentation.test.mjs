import assert from "node:assert/strict";
import { test } from "node:test";
import { parseEther } from "viem";
import { PHASE_PROFILES, presetPhases, buildProjectConfig } from "../src/lib/createProjectConfig.ts";
import { projectTitle, replacementSuggestion, projectRole } from "../src/lib/projectPresentation.ts";

test("new templates have three distinct targets, conserve the selected total and preserve minimum approval values", () => {
  for (const profile of Object.keys(PHASE_PROFILES)) {
    const phases = presetPhases("0.123456789123456789", profile);
    assert.equal(new Set(phases.map(p => p.targetEth)).size, 3);
    assert.equal(phases.reduce((sum,p) => sum + parseEther(p.targetEth),0n), parseEther("0.123456789123456789"));
    for (const p of phases) assert.equal(parseEther(p.minimumEth),parseEther(p.targetEth)*60n/100n);
  }
  assert.equal(buildProjectConfig({name:"Test",founder:"0x1111111111111111111111111111111111111111", nowTimestamp:100n, fundingHours:24, reviewWindowSeconds:120, phases:presetPhases("abc","product")}).ok,false);
});

test("legacy project display names are shortened without changing source names; separate budgets and wallet-derived roles", () => {
  const first = "CodeProof · Better Code Crew (Demo)";
  assert.equal(projectTitle(first), "CodeProof");
  assert.notEqual(replacementSuggestion(first).target, replacementSuggestion("CoSig Vault · Co-Signer Crew (Demo)").target);
  assert.equal(projectTitle("My Demo App"),"My Demo App");
  const base = { isFounder: false, isReporter: false };
  const address = "0x1111111111111111111111111111111111111111";
  assert.equal(projectRole(base),"Ziyaretçi");
  assert.equal(projectRole({...base,address}),"Potansiyel yatırımcı");
  assert.equal(projectRole({...base,address,isFounder:true}),"Kurucu");
  assert.equal(projectRole({...base,address,agreement:{funded:false,accepted:false,exited:false}}),"Teklif sahibi");
  assert.equal(projectRole({...base,address,agreement:{funded:true,accepted:true,exited:false}}),"Yatırımcı");
});
