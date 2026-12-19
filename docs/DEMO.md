# Demo & acceptance

## Before the demo
- 3+ team test wallets funded from https://faucet.monad.xyz (never share seed phrases).
- Contracts deployed on 10143 with a keystore; chain ID checked before broadcast; addresses in
  `apps/web/.env.local` and README; explorer links open.
- Audience path (D6/D7) rehearsed on 3 different phones.

## 3-minute script (adjust after decisions)
1. **Problem (15 s):** "Öğrenci 5.000 $ toplayamıyor, destekçi de parası kaybolur diye vermiyor."
2. **Solution (20 s):** project page — 3 milestones 30/40/30, rights follow money.
3. **Room funds (40 s):** QR on screen → audience gets test mUSD and funds; big screen counter fills.
4. **Founder submits milestone 1, room votes (40 s):** majority reached → tranche released and
   rights vested in one tx; show real tx hash + founder balance + rights units.
5. **Reject path (25 s):** second campaign: milestone rejected → backers claim refunds of the
   unspent part; earned rights stay.
6. **Why Monad + roadmap (20 s):** docs/MONAD.md table.
7. Show one error path (duplicate vote or unauthorized submit) if time allows.

## Acceptance checklist
- [ ] Contract tests green (paste summary in README)
- [ ] Real testnet addresses + explorer links
- [ ] Fund → vote → release → rights works from the UI on testnet
- [ ] Reject → refund works from the UI on testnet
- [ ] Audience can join and act from a phone in < 30 s
- [ ] Big screen updates live from chain events
- [ ] No fake transactions; fixture data labeled
