# MilestoneX — fund progress, not promises

**Sözlere değil, ilerlemeye fonla.** Each investor deposits native test MON into a project escrow and approves only their own agreed phase amount. Once a phase's minimum is reached, each approved payment can be settled. Settlement transfers MON and vests the corresponding non-transferable test units together. These units do not represent legal equity.

## Implementation status

- PR #34 contains the native escrow, factory and rights ledger. [Contract calls, timing and fees](docs/CONTRACT_SPEC.md) cover the 10,000-unit model. The contracts have local tests and still need independent review.
- The [AI service](backend/ai-review/README.md) provides advisory evidence reports. The project page can notify a connected investor when a matching report is available. The investor makes the payment decision.
- **MetaMask rehearsal** · [Run the local demo](docs/DEMO.md) using the opt-in `/demo` and `/demo/[escrow]` pages. These use the three v1 ABIs from #34. The main web pages also use the v1 interfaces after #44.

## Why Monad

Every project deploys its own escrow and rights ledger. Only creation touches the factory registry. Two campaigns can process independent payments without updating a common treasury. This layout targets [Monad's parallel execution model](https://docs.monad.xyz/).

| Monad property (per Monad docs) | How MilestoneX uses it |
| --- | --- |
| **300 ms blocks · 600 ms finality** | Individual approvals and atomic native MON payout + `ProjectRights` vesting settle promptly after confirmation. |
| **Sub-cent fees** | Small native MON contributions (e.g. 0.01 test MON) and per-phase approvals stay practical. |
| **Optimistic parallel execution** | One isolated `MilestoneEscrow` + `ProjectRights` pair per project — zero shared treasury hot storage in fund/approve/settle/refund paths. |
| **EVM bytecode compatible** | Built with Solidity `^0.8.24`, OpenZeppelin v5.1.0, Foundry, and wagmi/viem; portable audits and tooling. |

**Monad-specific engineering handled:**
- **Gas limit is charged, not gas used** → frontend sets explicit `gas = estimate × 1.15` (`apps/web/src/lib/tx.ts`).
- **Reserve balance rule** → one-tx native MON `fund()` (no ERC-20 approve step) and awaiting each receipt before sending the next tx from the same wallet.
- **`block.timestamp` timing** → all funding, submission, and review windows use `block.timestamp` rather than `block.number` (300 ms blocks).
- **No `transfer()` / `send()`** → native MON payouts use low-level `call` with reentrancy guard and checks-effects-interactions.

See [docs/MONAD.md](docs/MONAD.md) for sourced facts and [docs/measurements/README.md](docs/measurements/README.md) for measurement methodology. Live Monad Testnet gas and parallel-pools measurements are tracked in `#12` and `#13`. No throughput or finality claim is made from local simulations.

## Prior art & originality

| Project | What it does | Gap MilestoneX fills |
| --- | --- | --- |
| Smart Invoice (Raid Guild) | Escrow + milestones + arbitration, 1 client ↔ 1 provider | Many backers, per-investor approval, vesting rights |
| dannwaneri/milestone-escrow (Monad) | Single client ↔ freelancer USDC escrow, auto-release after timeout | Crowdfunding, rights vesting, protected refunds |
| Milestone crowdfunding dApps (OpenPledge, Escrow Protocol…) | Backer-approved releases | Atomic rights vesting with payout + founder protection |
| MolochDAO ragequit | Pro-rata exit from treasury | Inspiration for per-investor protected refund |
| Juicebox / Allo | Programmable treasury / capital allocation | Milestone-gated rights vesting |

See [docs/PRODUCT.md](docs/PRODUCT.md) for full scope and decision boundaries.

## Security review & test summary

- **Automated review (`#2`, closed):** Second automated review of the merged v1 contracts (`contracts/src`) found **0 critical / 0 high** findings.
- **Invariant fuzzing:** ~15k random calls across 4 investors confirmed conservation (`balance == funded − released − refunded − feesClaimed`), no double claims, and clean draining to zero balance and zero reserved rights.
- **Known limits (disclosed in [docs/CONTRACT_SPEC.md](docs/CONTRACT_SPEC.md)):** sock-puppet minimum risk, rejecting founder wallet, late finalize vs `cancelExpired`, unfunded accepted offers pinning rights until expiry, exit-fee avoidance via review `reject`, and un-decremented `backerCount`.
- **Pinned testnet fork rehearsal (`#50`):** `DemoBTest` replays real MileStoneX B state at Monad Testnet block `89489247` (`DEMO_FORK_RPC=https://monad-testnet.drpc.org forge test --match-contract DemoBTest -vv`). No human audit has been completed yet.

## Demo video

- 3-minute demo video (`#14`): recording in progress — final link will be added before submission.

## What to verify

| Existing pattern | MileStoneX demonstration |
| --- | --- |
| Single-client milestone escrow | Two backers authorize their own negotiated payment amounts independently. |
| Pooled funding approval | Meeting the minimum never authorizes another investor's tranche. |
| Project rights allocated at deposit | Settlement and vesting occur together. Rejection preserves earned units. |

See the [product comparison](docs/PRODUCT.md) and [payment specification](docs/CONTRACT_SPEC.md). In the local 0.1 MON scenario, one investor exits during phase two with a 0.032 MON refund while the other finishes the project. The founder receives 0.068 MON. Reproduce it with `forge test --match-test test_DemoPaymentAndProtectedExitThroughCompletion -vv` in `contracts`.

## Local rehearsal

From the repository root, run these commands with Foundry, Node.js and Git available.

```sh
git submodule update --init
cd contracts
forge build
forge test -vv
forge script script/Deploy.s.sol --chain-id 31337
node script/preflight.mjs
```

The rehearsal uses local fixtures without broadcasting. The last command checks local ABI files and reads the Monad testnet RPC. Set `MONAD_TESTNET_RPC` to select a different testnet RPC for that check. Refresh generated interfaces with `bash script/export-abi.sh` after contract changes.

The short rehearsal uses 2 hours of funding, submission deadlines at +3/+5/+7 hours from creation, and a 120-second review. Set `FUNDING_HOURS=24` for the recording schedule (+25/+27/+29 hours). Each campaign targets 0.1 test MON. Team funds total 200 test MON including fees. Simulate and check fees before signing.

For the web app, copy `apps/web/.env.example` to `apps/web/.env.local` and run `npm ci` and `npm run dev` from `apps/web`. Set the public AI service URL there only when the service is running. Never include private keys or service tokens.

## Monad testnet · chain 10143

Verified on 2026-12-19 by reading the factory registry, deployment receipts and each rights ledger's escrow address. The deployed factory runtime matched the local build. This check does not constitute a security audit.


### Project directory (web)

The public project directory shows only actual Monad Testnet campaigns from the factory; the former open-source showcase and simulated portfolio history are not rendered. Roles, founders, and funded wallet addresses are taken from blockchain records (wallet addresses are not verified real-world identities). Funded log history may be limited by public RPCs; the wallet lookup reads an agreement directly. The live AI report is advisory, with explicit service and publication states.

Founders can open a new campaign with editable project-specific targets and template distributions (20/35/45, 30/45/25, 15/50/35). Existing campaign addresses and fixed terms remain unchanged. Creating a new campaign requires the founder wallet's signature and gas; funds or rights are not migrated.

### Five technical rehearsal campaigns (verified on-chain under the same factory)

Created with founder wallet [`0xa0A6cd96Cb045B535Fc8b4827A482006e5bc1814`](https://testnet.monadvision.com/address/0xa0A6cd96Cb045B535Fc8b4827A482006e5bc1814) and verified with `apps/web/scripts/prepare-demo-seed.mjs` (all 5 return `ALREADY_EXISTS`):


See [team decisions](docs/DECISIONS.md), [demo plan](docs/DEMO.md) and [Monad notes](docs/MONAD.md).
