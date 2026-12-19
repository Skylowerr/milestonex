---
title: "[L2] Big-screen live view"
labels: area:live, P0
owner: P3
---
**Owner:** P3 · **Priority:** P0 · **Depends on:** #C3

### Tasks
- [ ] `/live/[escrow]`: huge funded counter + bar, backer count, current milestone vote bars + 50% line + countdown, event feed (Funded/Voted/Released/Rejected/Refund) with time + explorer link
- [ ] Event source: `watchContractEvent` over WebSocket, fallback polling
- [ ] Projector-friendly (1920×1080, high contrast)

### Acceptance
- [ ] Updates within ~1–2 s of a tx, read from chain only
