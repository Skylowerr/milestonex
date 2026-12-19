# Product & scope

> **2026-12-19 karar güncellemesi:** Hedef finansman varlığı native testnet MON. Her yatırımcı kendi payına onay verir; minimum aşama bütçesi dolana kadar fon kilitli kalır ve süre sonunda eşik sağlanmazsa yatırımcı iade alabilir. Ödeme gerçekleştiğinde önceden karşılıklı kabul edilen anlaşmaya göre yatırımcı hakları otomatik güncellenir. Aşama kanıtı ve AI incelemesi planlanır; AI yetkisi henüz kararlaştırılmadı. Aşağıdaki MockUSD, çoğunluk oylaması ve eski dağıtım akışları mevcut eski uygulamayı anlatır; yeni kararlarla uyumlu değildir. Kod, test, ABI ve demo henüz uyarlanmadı.


**Target users:** student founders, indie developers, early backers, supporters, campus incubators.

**Problem.** Small teams can't raise small checks; backers don't give because money disappears
with no accountability. Escrow-only tools (e.g. Smart Invoice) serve one client ↔ one contractor;
crowdfunding dApps release funds but hand out rights up front or protect only one side.

**Promise.** Capital is locked per project. Each milestone release is a collective decision of the
backers, weighted by capital. Payment and project rights move together, atomically. If the project
stops, backers pull back the unspent part. Released money and earned rights are final for the founder.

## Differentiators (originality)
1. **Rights follow money** — rights vest only as capital is released; nobody owns a stake in unspent cash.
2. **Two-sided protection** — pro-rata refund of unspent funds for backers; finality of released
   tranches (+ optional optimistic mode against voter apathy) for founders.
3. **Micro-backer scale** — sub-cent fees and sub-second finality make 10-dollar backers and
   frequent votes practical (see docs/MONAD.md).

## Priorities
**P0 (MVP — must have):** 3-milestone campaign (pre-deployed) · fund with test stablecoin ·
exact target / frozen weights · submit evidence URL+hash · capital-weighted vote · atomic payout +
rights checkpoint · cancel + pull refund · explorer links · clean web UI that records well ·
3-minute demo video.

**P1:** project directory, portfolio, gas-cost-per-action + parallel-pools measurement (real
numbers for the video), one-tx `fundWithPermit` in UI.

**P2 (roadmap only, not built today):** create-project form, audience/QR flows, arbiter/disputes, real stablecoins (USDC), attestations, identity/KYC
via licensed platforms, quadratic weighting, indexer, secondary-transfer rules.

## Non-goals / disclaimers
- ProjectRights are **non-transferable testnet project-right units** — not legal equity, no
  financial return, no guaranteed protection. In Turkey share-based crowdfunding goes through
  SPK-listed platforms; MilestoneX is positioned as the transparent escrow/milestone engine.
- An evidence hash proves *commitment* to a document, not the quality of the work.
- Majority/no-quorum risks and fund-lock deadlines must be disclosed in the UI.

## Prior art (researched)
| Project | What it does | Gap we fill |
|---|---|---|
| Smart Invoice (Raid Guild) | escrow + milestones + arbitration, 1 client ↔ 1 provider | many backers, voting, rights |
| dannwaneri/milestone-escrow (Monad) | single client↔freelancer USDC escrow, auto-release after timeout | crowdfunding, rights, refunds |
| Milestone crowdfunding dApps (OpenPledge, Escrow Protocol…) | backer-approved releases | rights vesting with release, founder protection |
| MolochDAO ragequit | pro-rata exit from treasury | inspiration for pro-rata refund |
| Juicebox / Allo | programmable treasury / capital allocation | milestone-gated rights |
