---
title: "[B1] Audience gas onboarding (MON drip API)"
labels: area:demo, P0, needs-decision
owner: P4
---
**Owner:** P4 (Görev adamı B) · **Priority:** P0 · **Depends on:** decision D6/D7

### Context
Audience wallets need a little testnet MON for gas. Monad reserve-balance rule: don't send several txs from the drip wallet in parallel without nonce management; await receipts or queue.

### Tasks
- [ ] Next.js API route `apps/web/src/app/api/drip` sending X MON from a team testnet wallet (key only in server env, never in repo)
- [ ] Per-address + per-IP rate limit, max total budget
- [ ] Queue sends sequentially from the drip wallet

### 🟡 KARAR
- **D6/D7** Is a drip needed at all? Amount per address, total budget, which wallet funds it
- Hosting for the demo (local laptop + tunnel / Vercel)

### Acceptance
- [ ] 20 sequential drips succeed on testnet, logged tx hashes
