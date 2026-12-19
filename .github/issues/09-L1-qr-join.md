---
title: "[L1] Audience QR join flow (mobile)"
labels: area:live, P0, needs-decision
owner: P3
---
**Owner:** P3 · **Priority:** P0 · **Depends on:** #C3 (for real addresses), decision D6/D7
**Skill:** `live-demo-ux`

### Tasks
- [ ] `/join/[escrow]`: step 1 wallet → step 2 get test mUSD → step 3 fund preset amount → step 4 vote when review opens
- [ ] Big QR component for the projector (`qrcode.react`)
- [ ] Friendly errors (TR), progress persisted in localStorage

### 🟡 KARAR
- **D6** Onboarding: burner key in browser + MON drip / MetaMask only / embedded wallet SDK
- **D7** If drip: who funds, how much MON per address, rate limit (coordinate with #B1)
- Preset contribution amount (e.g. 1 / 5 / 10 mUSD)

### Acceptance
- [ ] A non-crypto person funds + votes from a phone in < 30 s (tested on 3 phones)
