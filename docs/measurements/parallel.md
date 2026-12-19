# MilestoneX v1 Native-MON Parallel Pools Evidence (Monad Testnet)

- **Date (UTC):** 2026-12-19T11:34:07.347Z
- **Git commit:** `55b94c2`
- **Chain ID:** `10143` (Monad testnet)
- **RPC:** `https://monad-testnet.drpc.org`
- **ABI:** `apps/web/src/abi/v1/` (PR #34 native MON escrow)
- **Campaign A:** `0x1303d8534dca2bEdb964bd8b35E1255bA2BbE993`
- **Campaign B:** `0x30fD8B3598a1f13f56a4350aB44A767e8C8884Af`
- **Concurrency model:** 4 distinct wallets per round across 2 round(s), strictly **1 in-flight tx per wallet** (Monad reserve-balance rule)

> **Honesty notice:**
> - `Submit→Receipt (ms)` is local client round-trip latency, **not** protocol finality.
> - We make **no TPS or protocol finality claims** beyond the official Monad documentation (300 ms block time, 600 ms finality per `docs/MONAD.md`).
> - Same-block inclusion shows both independent campaign contracts can be processed concurrently with disjoint state; it is not a benchmark of Monad's maximum throughput.

## Transaction log

| Round | Campaign | Wallet | Action | Block | Tx Index | Gas Used | Fee Paid [Limit] (MON) | Submit→Receipt (ms) | Tx Hash |
|---|---|---|---|---:|---:|---:|---:|---:|---|
| R1 | Campaign A | wallet-1 | fund (native MON) | `89497729` | 1 | 92,932 | 0.009479 | 1595 | [0x34b1546e…da7987](https://testnet.monadvision.com/tx/0x34b1546e6ed99579ad42a1696ef9975e0aa7a95daafdb5757476c56e2cda7987) |
| R1 | Campaign B | wallet-4 | fund (native MON) | `89497730` | 1 | 92,932 | 0.009479 | 2514 | [0x761f7930…d29dfc](https://testnet.monadvision.com/tx/0x761f7930dd8303cdc834bb47c94627244d49ca0d094a75e65f046eab9ed29dfc) |
| R1 | Campaign B | wallet-2 | fund (native MON) | `89497730` | 2 | 92,932 | 0.009479 | 2635 | [0x8ca23310…c19e1d](https://testnet.monadvision.com/tx/0x8ca2331052c3051e698d154242daf467ff4f403a3bef2e8a0237836545c19e1d) |
| R1 | Campaign A | wallet-3 | fund (native MON) | `89497730` | 3 | 92,932 | 0.009479 | 2636 | [0x32bf80cd…d30994](https://testnet.monadvision.com/tx/0x32bf80cd1494a4db59ce5c2b9193a42c38b1d236fa61147091d1a36638d30994) |
| R2 | Campaign B | wallet-4 | approve (#0) | `89497786` | 1 | 175,882 | 0.017940 | 851 | [0x55e0ac35…d2759e](https://testnet.monadvision.com/tx/0x55e0ac35a7365ea424882bf577526eb41ebabd409490ac3644bf5faa52d2759e) |
| R2 | Campaign B | wallet-2 | approve (#0) | `89497786` | 2 | 175,882 | 0.017940 | 940 | [0x6b899168…8f7f3e](https://testnet.monadvision.com/tx/0x6b8991683e4eba5729ffb4e47a5de9341ae180bea42de31cd77cfb83c18f7f3e) |
| R2 | Campaign A | wallet-3 | approve (#0) | `89497786` | 3 | 175,882 | 0.017940 | 852 | [0x02225efd…573d84](https://testnet.monadvision.com/tx/0x02225efd1e7ca48cc6708867eb677a0e6765df7d5c9aa00613fbe56500573d84) |
| R2 | Campaign A | wallet-1 | approve (#0) | `89497786` | 4 | 175,882 | 0.017940 | 850 | [0x4c6c7ba1…cd415f](https://testnet.monadvision.com/tx/0x4c6c7ba17748487d0265472fdc50d6cab212cd3ee2798ff801e6c7da3acd415f) |

## Observed block landing (independent campaigns in the same block)

Both Campaign A (`0x1303d8534dca2bEdb964bd8b35E1255bA2BbE993`) and Campaign B (`0x30fD8B3598a1f13f56a4350aB44A767e8C8884Af`) had independent transactions included in **2 shared block(s)**. Because each campaign deploys its own isolated `MilestoneEscrow` + `ProjectRights` storage (no global hot mapping), these transactions touch disjoint state slots.

- **Round 1:** 4 concurrent txs across 2 block(s) (block span: 2, shared A+B blocks: **1**)
- **Round 2:** 4 concurrent txs across 1 block(s) (block span: 1, shared A+B blocks: **1**)

```text
Block 89497729: [R1 Campaign A:wallet-1#1]
Block 89497730: [R1 Campaign B:wallet-4#1]  [R1 Campaign B:wallet-2#2]  [R1 Campaign A:wallet-3#3]  <-- A & B in SAME block
Block 89497786: [R2 Campaign B:wallet-4#1]  [R2 Campaign B:wallet-2#2]  [R2 Campaign A:wallet-3#3]  [R2 Campaign A:wallet-1#4]  <-- A & B in SAME block
```

## Raw CSV

```csv
round,campaign_label,campaign_address,action,wallet_label,wallet_address,block_number,tx_index,gas_estimate,gas_limit_sent,gas_used,fee_paid_limit_mon,submit_to_receipt_ms,tx_hash
1,A,0x1303d8534dca2bEdb964bd8b35E1255bA2BbE993,"fund (native MON)",wallet-1,0xAb223560ece81b3bF269c40ed472B1366645a0bF,89497729,1,80811,92932,92932,0.009479,1595,0x34b1546e6ed99579ad42a1696ef9975e0aa7a95daafdb5757476c56e2cda7987
1,B,0x30fD8B3598a1f13f56a4350aB44A767e8C8884Af,"fund (native MON)",wallet-4,0xD3454512980387d5790960F75B2950D88C0dAEB0,89497730,1,80811,92932,92932,0.009479,2514,0x761f7930dd8303cdc834bb47c94627244d49ca0d094a75e65f046eab9ed29dfc
1,B,0x30fD8B3598a1f13f56a4350aB44A767e8C8884Af,"fund (native MON)",wallet-2,0x2bb5Ad0677542027FE77243c7B976C595c8924E1,89497730,2,80811,92932,92932,0.009479,2635,0x8ca2331052c3051e698d154242daf467ff4f403a3bef2e8a0237836545c19e1d
1,A,0x1303d8534dca2bEdb964bd8b35E1255bA2BbE993,"fund (native MON)",wallet-3,0xAeE6C9E2DD32d9ead532BCA910f39C933cD5d443,89497730,3,80811,92932,92932,0.009479,2636,0x32bf80cd1494a4db59ce5c2b9193a42c38b1d236fa61147091d1a36638d30994
2,B,0x30fD8B3598a1f13f56a4350aB44A767e8C8884Af,"approve (#0)",wallet-4,0xD3454512980387d5790960F75B2950D88C0dAEB0,89497786,1,152941,175882,175882,0.017940,851,0x55e0ac35a7365ea424882bf577526eb41ebabd409490ac3644bf5faa52d2759e
2,B,0x30fD8B3598a1f13f56a4350aB44A767e8C8884Af,"approve (#0)",wallet-2,0x2bb5Ad0677542027FE77243c7B976C595c8924E1,89497786,2,152941,175882,175882,0.017940,940,0x6b8991683e4eba5729ffb4e47a5de9341ae180bea42de31cd77cfb83c18f7f3e
2,A,0x1303d8534dca2bEdb964bd8b35E1255bA2BbE993,"approve (#0)",wallet-3,0xAeE6C9E2DD32d9ead532BCA910f39C933cD5d443,89497786,3,152941,175882,175882,0.017940,852,0x02225efd1e7ca48cc6708867eb677a0e6765df7d5c9aa00613fbe56500573d84
2,A,0x1303d8534dca2bEdb964bd8b35E1255bA2BbE993,"approve (#0)",wallet-1,0xAb223560ece81b3bF269c40ed472B1366645a0bF,89497786,4,152941,175882,175882,0.017940,850,0x4c6c7ba17748487d0265472fdc50d6cab212cd3ee2798ff801e6c7da3acd415f
```
