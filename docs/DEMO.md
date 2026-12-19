# Demo video (3 minutes) & acceptance

> **2026-12-19 karar güncellemesi:** Hedef finansman varlığı native testnet MON. Her yatırımcı kendi payına onay verir; minimum aşama bütçesi dolana kadar fon kilitli kalır ve süre sonunda eşik sağlanmazsa yatırımcı iade alabilir. Ödeme gerçekleştiğinde önceden karşılıklı kabul edilen anlaşmaya göre yatırımcı hakları otomatik güncellenir. Aşama kanıtı ve AI incelemesi planlanır; AI yetkisi henüz kararlaştırılmadı. Aşağıdaki MockUSD, çoğunluk oylaması ve eski dağıtım akışları mevcut eski uygulamayı anlatır; yeni kararlarla uyumlu değildir. Kod, test, ABI ve demo henüz uyarlanmadı.


Presentation = a **pre-recorded 3-minute video**. No live audience interaction, no QR.
Everything shown must be a real Monad testnet transaction (show explorer links / hashes).

## Recording prerequisites
- Contracts deployed on 10143 (#3), addresses in `apps/web/.env.local` + README.
- 3 team wallets (founder + 2 backers) funded from https://faucet.monad.xyz; separate browser
  profiles so switching wallets on camera is clean. Never show seed phrases or keys.
- Campaign A fresh for the happy path; campaign B prepared for the reject path (#4).
- Production decisions: D13, D15, D16 in docs/DECISIONS.md.

## Script (target 2:55)
| Time | Scene | On screen |
|---|---|---|
| 0:00–0:15 | Problem | "Students can't raise small checks; backers fear the money disappears." |
| 0:15–0:35 | Solution | Project page: 3 milestones 30/40/30, "rights follow money" diagram |
| 0:35–1:05 | Funding | Backer A funds 60, backer B 40 → target reached, state Active (tx links) |
| 1:05–1:45 | Milestone 1 | Founder submits evidence → A approves (>50%) → finalize: payment + rights in one tx; founder balance & rights units update |
| 1:45–2:15 | Reject path | Campaign B: milestone rejected → backers claim refunds of unspent part; earned rights stay |
| 2:15–2:40 | Why Monad | docs/MONAD.md table + real gas-cost numbers (#12/#13 if decided) |
| 2:40–2:55 | Roadmap & close | P2 list, repo link, team |

## Acceptance
- [ ] Contract tests green (summary in README)
- [ ] Real testnet addresses + explorer links
- [ ] Fund → vote → release → rights and reject → refund recorded from the UI
- [ ] Video ≤ 3:00, readable at 1080p, audio/subtitles clear
- [ ] No fake transactions; any speed-up/cut in the edit is disclosed or obvious
