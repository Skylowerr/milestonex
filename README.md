# MilestoneX — fund progress, not promises

**Sözlere değil, ilerlemeye fonla.** Each investor deposits native test MON into a project escrow and approves only their own agreed phase amount. Once a phase's minimum is reached, each approved payment can be settled. Settlement transfers MON and vests the corresponding non-transferable test units together. These units do not represent legal equity.

## Implementation status

- PR #34 contains the native escrow, factory and rights ledger. [Contract calls, timing and fees](docs/CONTRACT_SPEC.md) cover the 10,000-unit model. The contracts have local tests and still need independent review.
- The [AI service](backend/ai-review/README.md) provides advisory evidence reports. The project page can notify a connected investor when a matching report is available. The investor makes the payment decision.
- **MetaMask rehearsal** · [Run the local demo](docs/DEMO.md) using the opt-in `/demo` and `/demo/[escrow]` pages. These use the three v1 ABIs from #34. The public directory and legacy transaction panel still need #29. Do not use the legacy panel for native funds.

## Why Monad

Every project deploys its own escrow and rights ledger. Only creation touches the factory registry. Two campaigns can process independent payments without updating a common treasury. This layout targets [Monad's parallel execution model](https://docs.monad.xyz/). The app estimates gas, adds 15% and waits for each receipt. No throughput or live fee claim is made from local simulations.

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

No deployment is claimed. The deploy script requires `DEMO_FOUNDER` to match the selected sender, plus `DEMO_NAME_A` and `DEMO_NAME_B`. An optional separate `REPORTER_ADDRESS` can anchor advisory reports. Record real factory, escrow and rights addresses plus an explorer transaction link after #3.

See [team decisions](docs/DECISIONS.md), [demo plan](docs/DEMO.md) and [Monad notes](docs/MONAD.md).
