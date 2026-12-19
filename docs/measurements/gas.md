# MilestoneX v1 Native-MON Gas Cost Measurement (Monad Testnet)

- **Date (UTC):** 2026-12-19T11:28:58.689Z
- **Git commit:** `869dba7`
- **Chain ID:** `10143` (Monad testnet)
- **RPC:** `https://monad-testnet.drpc.org`
- **ABI:** `apps/web/src/abi/v1/` (PR #34 native MON escrow)
- **Measurement escrow:** `0x2C310D63614CdEBD496BaC8FF862cf06a9884b70`
- **Gas limit margin used:** `1.15x` (`11500` bps, matching `apps/web/src/lib/tx.ts`)
- **Currency display:** MON + gas units only (no USD conversion, per `docs/DECISIONS.md` `D14`).

> **Monad gas rule:** Monad charges the full **gas limit**, not `gasUsed`. Below we show both what was actually paid (`gasLimitSent × effectiveGasPrice`) and what `gasUsed × effectiveGasPrice` would have been.
>
> **Honesty note:** `Submit→Receipt (ms)` is local client round-trip latency, **not** protocol finality.

## Per-action measurements

| Action | Gas Est | Gas Limit Sent | Gas Used | Limit / Used | Eff. Gas Price (gwei) | Fee Paid [Limit] (MON) | Fee if Used (MON) | Overhead (MON) | Submit→Receipt (ms) | Tx Hash |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| createProject | 3,006,381 | 3,457,338 | 3,457,338 | 100.0% | 102.00 | 0.352648 | 0.352648 | 0 | 4155 | [0x73f2ab4f…36d889](https://testnet.monadvision.com/tx/0x73f2ab4ff342bb8577ffb9f8d8baef5f63d4865a70302efc166fabe6f536d889) |
| offer (backer1) | 191,128 | 219,797 | 219,797 | 100.0% | 102.00 | 0.022419 | 0.022419 | 0 | 1820 | [0x14d054d6…f823b3](https://testnet.monadvision.com/tx/0x14d054d632b4818334a0bf3fb4766d0612032a74fddcfa9757afe78b9ef823b3) |
| offer (backer2) | 191,104 | 219,769 | 219,769 | 100.0% | 102.00 | 0.022416 | 0.022416 | 0 | 20913 | [0x659bdf07…833220](https://testnet.monadvision.com/tx/0x659bdf07a31cef62292322985911f8eb7cdee20bcf372cfba54f90480b833220) |
| accept (backer1) | 105,810 | 121,681 | 121,681 | 100.0% | 102.00 | 0.012411 | 0.012411 | 0 | 8935 | [0xc8f54bbd…37461e](https://testnet.monadvision.com/tx/0xc8f54bbdb45ac4a84305664d6f3a884af1a5d0b10621355470fffbd7be37461e) |
| accept (backer2) | 105,810 | 121,681 | 121,681 | 100.0% | 102.00 | 0.012411 | 0.012411 | 0 | 7862 | [0x2d2aa8fb…5951a8](https://testnet.monadvision.com/tx/0x2d2aa8fb4f1594d9e86e2c519872a84c1aa3bf47e7fa4de2e88d2eb33e5951a8) |
| fund (native MON, b1) | 80,811 | 92,932 | 92,932 | 100.0% | 102.00 | 0.009479 | 0.009479 | 0 | 2014 | [0x32a6f657…b5d27d](https://testnet.monadvision.com/tx/0x32a6f657f26b6c3fbcbfde25cf854ce2c15876df341b1be578e4621402b5d27d) |
| fund (native MON, b2) | 46,676 | 53,677 | 53,677 | 100.0% | 102.00 | 0.005475 | 0.005475 | 0 | 7193 | [0x4c9bc2cb…a5b732](https://testnet.monadvision.com/tx/0x4c9bc2cbfc07b9ae9731d38f12c0beb44fbcf34ad219b0c4294ac8627ea5b732) |
| start | 60,495 | 69,569 | 69,569 | 100.0% | 102.00 | 0.007096 | 0.007096 | 0 | 26141 | [0x18f7bff8…4f738f](https://testnet.monadvision.com/tx/0x18f7bff803999faa873471296e0c727d0eee14337aac9f47c4e7eccc9a4f738f) |
| submitMilestone (#0) | 132,096 | 151,910 | 151,910 | 100.0% | 102.00 | 0.015495 | 0.015495 | 0 | 2598 | [0x8ef0c0ba…ab1f75](https://testnet.monadvision.com/tx/0x8ef0c0baa5642a45dd0df3b360a5ee690d14c0b66eaf906d0db4a2d9e5ab1f75) |
| approve (#0, backer1) | 152,941 | 175,882 | 175,882 | 100.0% | 102.00 | 0.017940 | 0.017940 | 0 | 3333 | [0x370f318e…3e4abc](https://testnet.monadvision.com/tx/0x370f318ea475d35017d9a37f2743c4b66cab8cad53315e02de5b46b00e3e4abc) |
| approve (#0, backer2) | 135,874 | 156,255 | 156,255 | 100.0% | 102.00 | 0.015938 | 0.015938 | 0 | 1008 | [0xffda185a…5dc0cc](https://testnet.monadvision.com/tx/0xffda185a96d5063cb094dea7ca60ace93db23891bd27076909d34427a55dc0cc) |
| settle (#0, backer1) | 224,256 | 257,894 | 257,894 | 100.0% | 102.00 | 0.026305 | 0.026305 | 0 | 6665 | [0x87071fbd…c8e285](https://testnet.monadvision.com/tx/0x87071fbd598336d5426e8a1aa95ff970ea51724538e5493c7764b736dbc8e285) |
| settle (#0, backer2) | 207,121 | 238,189 | 238,189 | 100.0% | 102.00 | 0.024295 | 0.024295 | 0 | 8062 | [0x6a55cd1d…e85426](https://testnet.monadvision.com/tx/0x6a55cd1db18eb8af12063a2657558ce37aef403b9483b0ec844cdeee47e85426) |
| finalizeMilestone (#0) | 61,276 | 70,467 | 70,467 | 100.0% | 102.00 | 0.007188 | 0.007188 | 0 | 3639 | [0xf355a3b6…008f3c](https://testnet.monadvision.com/tx/0xf355a3b6ce5f15959dc8b69ddbe014161eba58ed45eae3044aee8cbe49008f3c) |
| submitMilestone (#1) | 132,096 | 151,910 | 151,910 | 100.0% | 102.00 | 0.015495 | 0.015495 | 0 | 9399 | [0x7f1f27e8…e94125](https://testnet.monadvision.com/tx/0x7f1f27e86866ef170ac5a588b21c9043c052f0d859428faa1f404220b5e94125) |
| reject (#1, backer2) | 138,000 | 158,700 | 158,700 | 100.0% | 102.00 | 0.016187 | 0.016187 | 0 | 1456 | [0xcb4e0e12…1d52ed](https://testnet.monadvision.com/tx/0xcb4e0e121773a23c999dfc95808df6efbd813caad277ad0057c328a8e91d52ed) |
| claimRefund (backer2) | 80,318 | 92,365 | 92,365 | 100.0% | 102.00 | 0.009421 | 0.009421 | 0 | 4973 | [0x06feef7b…3f82b4](https://testnet.monadvision.com/tx/0x06feef7be52b32e302b87ebb4d26640625c7f77cdeaa5dcf82a9f305343f82b4) |
| stop (founder) | 34,738 | 39,948 | 39,948 | 100.0% | 102.00 | 0.004075 | 0.004075 | 0 | 1006 | [0xc785d91b…42a114](https://testnet.monadvision.com/tx/0xc785d91bbc76b5adc44a93997c6b1f4d4db410e036d4e9e17e61b83d1042a114) |
| claimRefund (backer1) | 140,127 | 161,146 | 161,146 | 100.0% | 102.00 | 0.016437 | 0.016437 | 0 | 33210 | [0x8d58eea3…06e135](https://testnet.monadvision.com/tx/0x8d58eea3d1942828e10ce5bc5619b812306fc18400557ec0b7e87ec7ff06e135) |

## Limit charged vs. gas estimate — margin analysis

On Monad, the transaction receipt reports **`receipt.gasUsed === gasLimitSent`** (`100.0%` on all 19/19 live transactions above) — directly confirming on-chain that **Monad charges the full gas limit sent**, not just EVM execution gas. Comparing `gasLimitSent (×1.15)` against `eth_estimateGas` shows the true cost of our safety margin:

- **Total `eth_estimateGas` (19 txs):** `5,227,058 gas` (`0.533160 MON` at `102 gwei`)
- **Total `gasLimitSent` charged (19 txs, `×1.15`):** `6,011,109 gas` (**`0.613133 MON`**)
- **Total `×1.15` margin overhead (vs. estimate):** **`0.079973 MON`** (`+15.0%`, zero reverts across 19/19 txs)
- **User actions only (18 txs, excluding one-time `createProject`):** **`0.260485 MON`** total (**`0.014471 MON`** average per action; native `fund()` = `0.005475–0.009479 MON`, `approve()` = `0.015938–0.017940 MON`, `settle()` = `0.024295–0.026305 MON`, `claimRefund()` = `0.009421–0.016437 MON`)
- **Recommendation:** **Keep `1.15x`** (or tighten to **`1.10x`** for cost-sensitive user calls in `apps/web/src/lib/tx.ts`, saving ~4.3% of paid gas). Explicit `estimate × 1.15` prevents wallet default over-provisioning (which can charge 2×–5× more on Monad) while delivering **0% reverts** across all 19 live actions.

## Raw CSV

```csv
action,wallet_role,wallet_address,block_number,gas_estimate,gas_limit_sent,gas_used,used_over_est_pct,limit_over_used_pct,effective_gas_price_wei,effective_gas_price_gwei,fee_paid_limit_mon,fee_if_used_mon,overhead_mon,submit_to_receipt_ms,tx_hash
"createProject",founder,0x9e8155F91f7DC8Ae9aA22c0E3B4809Be0E030a84,89496189,3006381,3457338,3457338,114.99,100.00,102000000000,102,0.352648,0.352648,0,4155,0x73f2ab4ff342bb8577ffb9f8d8baef5f63d4865a70302efc166fabe6f536d889
"offer (backer1)",backer1,0xAb223560ece81b3bF269c40ed472B1366645a0bF,89496203,191128,219797,219797,114.99,100.00,102000000000,102,0.022419,0.022419,0,1820,0x14d054d632b4818334a0bf3fb4766d0612032a74fddcfa9757afe78b9ef823b3
"offer (backer2)",backer2,0x2bb5Ad0677542027FE77243c7B976C595c8924E1,89496275,191104,219769,219769,114.99,100.00,102000000000,102,0.022416,0.022416,0,20913,0x659bdf07a31cef62292322985911f8eb7cdee20bcf372cfba54f90480b833220
"accept (backer1)",founder,0x9e8155F91f7DC8Ae9aA22c0E3B4809Be0E030a84,89496310,105810,121681,121681,114.99,100.00,102000000000,102,0.012411,0.012411,0,8935,0xc8f54bbdb45ac4a84305664d6f3a884af1a5d0b10621355470fffbd7be37461e
"accept (backer2)",founder,0x9e8155F91f7DC8Ae9aA22c0E3B4809Be0E030a84,89496348,105810,121681,121681,114.99,100.00,102000000000,102,0.012411,0.012411,0,7862,0x2d2aa8fb4f1594d9e86e2c519872a84c1aa3bf47e7fa4de2e88d2eb33e5951a8
"fund (native MON, b1)",backer1,0xAb223560ece81b3bF269c40ed472B1366645a0bF,89496356,80811,92932,92932,114.99,100.00,102000000000,102,0.009479,0.009479,0,2014,0x32a6f657f26b6c3fbcbfde25cf854ce2c15876df341b1be578e4621402b5d27d
"fund (native MON, b2)",backer2,0x2bb5Ad0677542027FE77243c7B976C595c8924E1,89496384,46676,53677,53677,114.99,100.00,102000000000,102,0.005475,0.005475,0,7193,0x4c9bc2cbfc07b9ae9731d38f12c0beb44fbcf34ad219b0c4294ac8627ea5b732
"start",founder,0x9e8155F91f7DC8Ae9aA22c0E3B4809Be0E030a84,89496474,60495,69569,69569,114.99,100.00,102000000000,102,0.007096,0.007096,0,26141,0x18f7bff803999faa873471296e0c727d0eee14337aac9f47c4e7eccc9a4f738f
"submitMilestone (#0)",founder,0x9e8155F91f7DC8Ae9aA22c0E3B4809Be0E030a84,89496490,132096,151910,151910,114.99,100.00,102000000000,102,0.015495,0.015495,0,2598,0x8ef0c0baa5642a45dd0df3b360a5ee690d14c0b66eaf906d0db4a2d9e5ab1f75
"approve (#0, backer1)",backer1,0xAb223560ece81b3bF269c40ed472B1366645a0bF,89496507,152941,175882,175882,114.99,100.00,102000000000,102,0.017940,0.017940,0,3333,0x370f318ea475d35017d9a37f2743c4b66cab8cad53315e02de5b46b00e3e4abc
"approve (#0, backer2)",backer2,0x2bb5Ad0677542027FE77243c7B976C595c8924E1,89496514,135874,156255,156255,114.99,100.00,102000000000,102,0.015938,0.015938,0,1008,0xffda185a96d5063cb094dea7ca60ace93db23891bd27076909d34427a55dc0cc
"settle (#0, backer1)",backer1,0xAb223560ece81b3bF269c40ed472B1366645a0bF,89496538,224256,257894,257894,114.99,100.00,102000000000,102,0.026305,0.026305,0,6665,0x87071fbd598336d5426e8a1aa95ff970ea51724538e5493c7764b736dbc8e285
"settle (#0, backer2)",backer2,0x2bb5Ad0677542027FE77243c7B976C595c8924E1,89496570,207121,238189,238189,114.99,100.00,102000000000,102,0.024295,0.024295,0,8062,0x6a55cd1db18eb8af12063a2657558ce37aef403b9483b0ec844cdeee47e85426
"finalizeMilestone (#0)",founder,0x9e8155F91f7DC8Ae9aA22c0E3B4809Be0E030a84,89496584,61276,70467,70467,114.99,100.00,102000000000,102,0.007188,0.007188,0,3639,0xf355a3b6ce5f15959dc8b69ddbe014161eba58ed45eae3044aee8cbe49008f3c
"submitMilestone (#1)",founder,0x9e8155F91f7DC8Ae9aA22c0E3B4809Be0E030a84,89496628,132096,151910,151910,114.99,100.00,102000000000,102,0.015495,0.015495,0,9399,0x7f1f27e86866ef170ac5a588b21c9043c052f0d859428faa1f404220b5e94125
"reject (#1, backer2)",backer2,0x2bb5Ad0677542027FE77243c7B976C595c8924E1,89496634,138000,158700,158700,115.00,100.00,102000000000,102,0.016187,0.016187,0,1456,0xcb4e0e121773a23c999dfc95808df6efbd813caad277ad0057c328a8e91d52ed
"claimRefund (backer2)",backer2,0x2bb5Ad0677542027FE77243c7B976C595c8924E1,89496658,80318,92365,92365,114.99,100.00,102000000000,102,0.009421,0.009421,0,4973,0x06feef7be52b32e302b87ebb4d26640625c7f77cdeaa5dcf82a9f305343f82b4
"stop (founder)",founder,0x9e8155F91f7DC8Ae9aA22c0E3B4809Be0E030a84,89496668,34738,39948,39948,114.99,100.00,102000000000,102,0.004075,0.004075,0,1006,0xc785d91bbc76b5adc44a93997c6b1f4d4db410e036d4e9e17e61b83d1042a114
"claimRefund (backer1)",backer1,0xAb223560ece81b3bF269c40ed472B1366645a0bF,89496779,140127,161146,161146,114.99,100.00,102000000000,102,0.016437,0.016437,0,33210,0x8d58eea3d1942828e10ce5bc5619b812306fc18400557ec0b7e87ec7ff06e135
```
