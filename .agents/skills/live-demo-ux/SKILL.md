---
name: live-demo-ux
description: Build the audience QR join flow and the big-screen live view (apps/web/src/app/join, apps/web/src/app/live) for the community-vote moment.
---
Goal: a stranger scans a QR and has funded + voted within 30 s on their phone; the projector shows it live.
- Wallet onboarding is decision D6, gas funding D7 — ask before building.
- Join page: big buttons, one action per screen, mobile-first, no jargon ("Destekle", "Onayla/Reddet"). Persist progress in localStorage so a refresh doesn't lose the wallet/step.
- Live page: huge funded counter + progress bar, current milestone vote bars (yes/no as % of total funded, 50% line), countdown to reviewEnd, scrolling event feed (Funded/Voted/Released/Rejected) with short address, time and explorer link. Read from chain events only.
- Handle reverts gracefully (duplicate vote, window closed) with friendly Turkish messages.
- Test on 3 phones + projector resolution before rehearsal.
