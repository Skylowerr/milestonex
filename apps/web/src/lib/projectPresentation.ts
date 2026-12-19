/** Human-readable labels for the original testnet fixtures. The on-chain names are untouched. */
const LEGACY_PROJECTS: Record<string, { title: string; target: string; profile: "product" | "research" | "infrastructure" }> = {
  "MileStoneX A": { title: "MileStoneX A", target: "0.11", profile: "research" },
  "MileStoneX B": { title: "MileStoneX B", target: "0.16", profile: "infrastructure" },
  "CodeProof · Better Code Crew (Demo)": { title: "CodeProof", target: "0.08", profile: "product" },
  "CoSig Vault · Co-Signer Crew (Demo)": { title: "CoSig Vault", target: "0.12", profile: "infrastructure" },
  "DealHunt Pool · DealHunter Collective (Demo)": { title: "DealHunt Pool", target: "0.09", profile: "product" },
  "Gradus Passport · Gradus Prime (Demo)": { title: "Gradus Passport", target: "0.07", profile: "research" },
  "TriLane · TriNadia (Demo)": { title: "TriLane", target: "0.15", profile: "infrastructure" },
};

export function projectTitle(raw?: string) {
  return raw ? LEGACY_PROJECTS[raw]?.title ?? raw : "Proje yükleniyor";
}
export function replacementSuggestion(raw?: string) {
  return raw ? LEGACY_PROJECTS[raw] : undefined;
}
export function shortWallet(address?: string) {
  return address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "Okunuyor…";
}
export function projectRole(user: { address?: string; isFounder: boolean; isReporter: boolean; agreement?: { funded: boolean; accepted: boolean; exited: boolean } }) {
  if (!user.address) return "Ziyaretçi";
  if (user.isFounder) return "Kurucu";
  if (user.isReporter) return "Rapor yayıncısı";
  if (user.agreement?.funded) return user.agreement.exited ? "Ayrılmış yatırımcı" : "Yatırımcı";
  if (user.agreement) return user.agreement.accepted ? "Fonlama bekleniyor" : "Teklif sahibi";
  return "Potansiyel yatırımcı";
}
