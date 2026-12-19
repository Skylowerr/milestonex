# Team decisions

Agents: if a decision you need is `OPEN`, **stop and ask the human** (see AGENTS.md → Decision
protocol). Record answers here: status `DECIDED`, date/time, who decided, one-line rationale.
"Current draft" = what the v0 code/scaffold does today, NOT a decision.

| ID | Question | Options | Current draft | Status |
|---|---|---|---|---|
| D1 | Product name & tagline | MilestoneX / Kademe / other | MilestoneX, "Fund progress, not promises" | OPEN |
| D2 | Funding asset | (a) MockUSD ERC20 + permit (b) native testnet MON | (a) — stable budget, avoids Monad reserve-balance limits on value sends, one-tx permit | OPEN |
| D3 | Default approval mode for the demo | Majority (>50% yes needed) / Optimistic (silence = approve, no > yes rejects) | both exist; demo A=Majority, B=Optimistic | OPEN |
| D4 | Rights split | investor pool vs founder pool (e.g. 20/80, 30/70) | 2,000 / 8,000 units (20/80) | OPEN |
| D5 | Review window & deadlines for the live demo | 60 s / 90 s / 120 s; deadline spacing | 60 s, submit deadlines +3/+5/+7 h | OPEN |
| D6 | Audience onboarding (QR) | (a) burner key in browser + MON drip (b) MetaMask only (c) embedded wallet SDK (Privy etc.) | none yet | OPEN |
| D7 | Who funds audience gas (if drip) and how much per person | team wallet, X MON / address, rate limit | none | OPEN |
| D8 | Create-project UI in demo? | build form / pre-deployed campaigns only | pre-deployed (Deploy.s.sol) | OPEN |
| D9 | Oversubscription behavior | accept only remaining (current) / revert if exceeds | accept remaining | OPEN |
| D10 | Evidence format for milestones | free URL + keccak hash / GitHub commit URL required / IPFS | URL + keccak256(URL) | OPEN |
| D11 | Dispute / arbiter in MVP? | none (P2) / simple arbiter address | none | OPEN |
| D12 | Visual direction / brand colors | team picks | Tailwind default + violet | OPEN |
| D13 | Pitch language & legal framing line | TR / EN; "testnet project-right units, not equity" wording | EN pitch, TR Q&A | OPEN |
| D14 | Parallel-pools demo on stage? | live script / recorded / skip | none | OPEN |

## Decided
_(move rows here with: ID · answer · who · time · rationale)_
