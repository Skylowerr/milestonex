# Team decisions

Agents: if a decision you need is `OPEN`, **stop and ask the human** (see AGENTS.md → Decision
protocol). Record answers here: status `DECIDED`, date/time, who decided, one-line rationale.
"Current draft" = what the v0 code/scaffold does today, NOT a decision.

| ID | Question | Options | Current draft | Status |
|---|---|---|---|---|
| D3 | Default approval mode for the demo | Majority (>50% yes needed) / Optimistic (silence = approve, no > yes rejects) | both exist; demo A=Majority, B=Optimistic | OPEN |
| D4 | Rights split | investor pool vs founder pool (e.g. 20/80, 30/70) | 2,000 / 8,000 units (20/80) | OPEN |
| D5 | Review window & deadlines for the live demo | 60 s / 90 s / 120 s; deadline spacing | 60 s, submit deadlines +3/+5/+7 h | OPEN |
| D8 | Create-project UI in MVP? | pre-deployed campaigns only (MVP) / build form | pre-deployed (Deploy.s.sol); form issue closed as MVP-out | OPEN |
| D9 | Oversubscription behavior | accept only remaining (current) / revert if exceeds | accept remaining | OPEN |
| D10 | Evidence format for milestones | free URL + keccak hash / GitHub commit URL required / IPFS | URL + keccak256(URL) | OPEN |
| D11 | Dispute / arbiter in MVP? | none (P2) / simple arbiter address | none | OPEN |
| D13 | Video narration language & legal framing line | TR / EN / TR + EN subtitles; "testnet project-right units, not equity" wording | EN narration | OPEN |
| D14 | Parallel-pools / gas measurement in the video? | short segment with real numbers / one slide / skip | none | OPEN |
| D15 | Video production | screen recording + voice-over / recording + subtitles only; tool (OBS, ScreenStudio, CapCut…); who narrates | none | OPEN |
| D16 | Which flows appear in the video | happy path + reject/refund (rec.) / happy path only | both | OPEN |

## Removed
- D6, D7 (audience QR onboarding & gas drip) — QR / live audience plan dropped; presentation is a 3-min video.

## Decided
- D1 · Name **MilestoneX**; web hero tagline in Turkish "Sözlere değil, ilerlemeye fonla." (EN pitch line stays "Fund progress, not promises") · Emirhan · 2026-12-19 · Web owner asked for the name first, then its description, on the landing page.
- D12 · Light mode, Mercury-inspired: warm off-white canvas, white bento cards, deep ink text, single indigo accent (#5266EB), Inter Tight (display) + Inter (text), lucide line icons (SF Symbols feel), soft fade/lift transitions · Emirhan · 2026-12-19 · Web owner's preference; bento-grid layout.
- D17 · Web UI language: **Turkish** · Emirhan · 2026-12-19 · Web owner's request. (Video narration language is still D13.)
- D2 · Native testnet MON · Osman · 2026-12-19 (Europe/Istanbul; exact time not recorded) · Available test MON is sufficient for the demo; no separate mock token faucet. Implementation and ABI changes pending.
