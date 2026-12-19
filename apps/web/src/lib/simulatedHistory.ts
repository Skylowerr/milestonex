export type SimOutcome =
  | "completed"
  | "rejected"
  | "active"
  | "voluntary_exit"
  | "review_timeout"
  | "minimum_missed"
  | "founder_stopped";

export interface SimPhase {
  label: string;
  amountWei: bigint;
  status: "paid" | "refunded" | "locked" | "exited_fee";
}

export interface SimulatedEntry {
  id: string;
  simulated: true;
  investorLabel: string;
  investorShort: string;
  projectTitle: string;
  teamTheme: string;
  outcome: SimOutcome;
  outcomeLabel: string;
  outcomeTone: "good" | "bad" | "warn" | "accent" | "neutral";
  decisionTag: string;
  dateLabel: string;
  /** 0-based phase index where exit or current state sits */
  phaseIndex: number;
  phaseCount: number;
  totalWei: bigint;
  paidWei: bigint;
  refundedWei: bigint;
  feeWei: bigint;
  lockedWei: bigint;
  /** D45 fee rate in basis points (0 for protected exits or active/completed) */
  feeBps: number;
  agreedUnits: number;
  vestedUnits: number;
  noteQuote: string;
  phases: SimPhase[];
}

const E15 = 1_000_000_000_000_000n; // 0.001 MON
const E14 = 100_000_000_000_000n; // 0.0001 MON

/**
 * Simulated investor portfolio fixtures (D23).
 * Uses small D29 native MON amounts and exact D45 exit fee & rights rounding math.
 * Always rendered under an explicit "Simülasyon" label — never mixed with live chain balances.
 */
export const SIMULATED_HISTORY: readonly SimulatedEntry[] = [
  {
    id: "sim-codeproof-complete",
    simulated: true,
    investorLabel: "Ayşe Y. (Simülasyon)",
    investorShort: "0x71aC…9e21",
    projectTitle: "CodeProof",
    teamTheme: "Better Code Crew · Demo",
    outcome: "completed",
    outcomeLabel: "Tamamlandı",
    outcomeTone: "good",
    decisionTag: "3/3 aşama onaylandı",
    dateLabel: "19 Ara 2026",
    phaseIndex: 2,
    phaseCount: 3,
    totalWei: 50n * E15,
    paidWei: 50n * E15,
    refundedWei: 0n,
    feeWei: 0n,
    lockedWei: 0n,
    feeBps: 0,
    agreedUnits: 500,
    vestedUnits: 500,
    noteQuote: "“Her aşamada commit kanıtı geldikçe onay verdim; ödeme ve hak birimlerim aynı işlemde tanımlandı.”",
    phases: [
      { label: "Aşama 1 · MVP", amountWei: 10n * E15, status: "paid" },
      { label: "Aşama 2 · Motor", amountWei: 20n * E15, status: "paid" },
      { label: "Aşama 3 · Canlı", amountWei: 20n * E15, status: "paid" },
    ],
  },
  {
    id: "sim-dealhunt-reject",
    simulated: true,
    investorLabel: "Mert K. (Simülasyon)",
    investorShort: "0x4b9F…18d0",
    projectTitle: "DealHunt Pool",
    teamTheme: "DealHunter Collective · Demo",
    outcome: "rejected",
    outcomeLabel: "Korumalı iade",
    outcomeTone: "bad",
    decisionTag: "D24 · Eksik teslim",
    dateLabel: "19 Ara 2026",
    phaseIndex: 1,
    phaseCount: 3,
    totalWei: 40n * E15,
    paidWei: 8n * E15,
    refundedWei: 32n * E15,
    feeWei: 0n,
    lockedWei: 0n,
    feeBps: 0,
    agreedUnits: 400,
    vestedUnits: 80,
    noteQuote: "“İkinci aşama teslimi eksik olduğu için kesintisiz çıktım; ilk aşamadan kazandığım haklar korundu.”",
    phases: [
      { label: "Aşama 1 · Çekirdek", amountWei: 8n * E15, status: "paid" },
      { label: "Aşama 2 · Entegrasyon", amountWei: 16n * E15, status: "refunded" },
      { label: "Aşama 3 · Yayın", amountWei: 16n * E15, status: "refunded" },
    ],
  },
  {
    id: "sim-cosigners-active",
    simulated: true,
    investorLabel: "Selin D. (Simülasyon)",
    investorShort: "0x9d2E…c407",
    projectTitle: "CoSig Vault",
    teamTheme: "Co-Signer Crew · Demo",
    outcome: "active",
    outcomeLabel: "Devam ediyor",
    outcomeTone: "accent",
    decisionTag: "Aşama 2 incelemede",
    dateLabel: "19 Ara 2026",
    phaseIndex: 1,
    phaseCount: 3,
    totalWei: 60n * E15,
    paidWei: 12n * E15,
    refundedWei: 0n,
    feeWei: 0n,
    lockedWei: 48n * E15,
    feeBps: 0,
    agreedUnits: 600,
    vestedUnits: 120,
    noteQuote: "“İlk aşama ödendi ve %1,2 hakkım işlendi; kalan 0,048 MON hâlâ proje kasasında kilitli.”",
    phases: [
      { label: "Aşama 1 · Kurulum", amountWei: 12n * E15, status: "paid" },
      { label: "Aşama 2 · Güvenlik", amountWei: 24n * E15, status: "locked" },
      { label: "Aşama 3 · Arayüz", amountWei: 24n * E15, status: "locked" },
    ],
  },
  {
    id: "sim-trilane-vol-p1",
    simulated: true,
    investorLabel: "Emre T. (Simülasyon)",
    investorShort: "0x2f6A…7b55",
    projectTitle: "TriLane",
    teamTheme: "TriNadia · Demo",
    outcome: "voluntary_exit",
    outcomeLabel: "Gönüllü çıkış",
    outcomeTone: "warn",
    decisionTag: "D45 · %5 kesinti",
    dateLabel: "18 Ara 2026",
    phaseIndex: 0,
    phaseCount: 3,
    totalWei: 40n * E15,
    paidWei: 0n,
    refundedWei: 38n * E15,
    feeWei: 2n * E15,
    lockedWei: 0n,
    feeBps: 500,
    agreedUnits: 400,
    vestedUnits: 0,
    noteQuote: "“Kendi likidite ihtiyacım için erken çıktım; D45 gereği %5 kesinti uygulandı, %95 cüzdanıma döndü.”",
    phases: [
      { label: "Aşama 1 · Çıkış", amountWei: 38n * E15, status: "refunded" },
      { label: "D45 Kesintisi (%5)", amountWei: 2n * E15, status: "exited_fee" },
    ],
  },
  {
    id: "sim-gradus-timeout",
    simulated: true,
    investorLabel: "Zeynep A. (Simülasyon)",
    investorShort: "0x6c1B…44aa",
    projectTitle: "Gradus Passport",
    teamTheme: "Gradus Prime · Demo",
    outcome: "review_timeout",
    outcomeLabel: "Süre doldu · İade",
    outcomeTone: "neutral",
    decisionTag: "D19 · Sessiz onay yok",
    dateLabel: "18 Ara 2026",
    phaseIndex: 1,
    phaseCount: 3,
    totalWei: 30n * E15,
    paidWei: 6n * E15,
    refundedWei: 24n * E15,
    feeWei: 0n,
    lockedWei: 0n,
    feeBps: 0,
    agreedUnits: 300,
    vestedUnits: 60,
    noteQuote: "“İnceleme penceresinde oy kullanmadım; sessizlik onay sayılmadığı için kalan payımı kesintisiz geri aldım.”",
    phases: [
      { label: "Aşama 1 · Şema", amountWei: 6n * E15, status: "paid" },
      { label: "Aşama 2 · Zaman aşımı", amountWei: 12n * E15, status: "refunded" },
      { label: "Aşama 3 · İptal", amountWei: 12n * E15, status: "refunded" },
    ],
  },
  {
    id: "sim-milestonex-min-miss",
    simulated: true,
    investorLabel: "Deniz Ö. (Simülasyon)",
    investorShort: "0x3a8C…f129",
    projectTitle: "CampusLab Escrow",
    teamTheme: "Örnek Kampüs Ekibi",
    outcome: "minimum_missed",
    outcomeLabel: "Eşik sağlanmadı",
    outcomeTone: "bad",
    decisionTag: "D25 · Minimum eşik",
    dateLabel: "17 Ara 2026",
    phaseIndex: 0,
    phaseCount: 3,
    totalWei: 20n * E15,
    paidWei: 0n,
    refundedWei: 20n * E15,
    feeWei: 0n,
    lockedWei: 0n,
    feeBps: 0,
    agreedUnits: 200,
    vestedUnits: 0,
    noteQuote: "“Aşama 1 minimum bütçesi %60 eşiğine ulaşmadı; tutarım otomatik iadeye açıldı ve %0 kesintiyle döndü.”",
    phases: [
      { label: "Aşama 1 · Eşik altında", amountWei: 4n * E15, status: "refunded" },
      { label: "Aşama 2 · İptal", amountWei: 8n * E15, status: "refunded" },
      { label: "Aşama 3 · İptal", amountWei: 8n * E15, status: "refunded" },
    ],
  },
  {
    id: "sim-codeproof-stopped",
    simulated: true,
    investorLabel: "Kaan B. (Simülasyon)",
    investorShort: "0x8e4D…301f",
    projectTitle: "CodeProof Lite",
    teamTheme: "Better Code Crew · Demo",
    outcome: "founder_stopped",
    outcomeLabel: "Kurucu durdurdu",
    outcomeTone: "neutral",
    decisionTag: "D21 · Korumalı iade",
    dateLabel: "17 Ara 2026",
    phaseIndex: 1,
    phaseCount: 3,
    totalWei: 50n * E15,
    paidWei: 10n * E15,
    refundedWei: 40n * E15,
    feeWei: 0n,
    lockedWei: 0n,
    feeBps: 0,
    agreedUnits: 500,
    vestedUnits: 100,
    noteQuote: "“Yetersiz kalan fon nedeniyle kurucu projeyi durdurdu; kalan 0,04 MON kesintisiz olarak bana döndü.”",
    phases: [
      { label: "Aşama 1 · Tamamlandı", amountWei: 10n * E15, status: "paid" },
      { label: "Aşama 2 · Durduruldu", amountWei: 20n * E15, status: "refunded" },
      { label: "Aşama 3 · Durduruldu", amountWei: 20n * E15, status: "refunded" },
    ],
  },
  {
    id: "sim-dealhunt-vol-p2",
    simulated: true,
    investorLabel: "Ece S. (Simülasyon)",
    investorShort: "0x5f0A…d982",
    projectTitle: "DealHunt Pool",
    teamTheme: "DealHunter Collective · Demo",
    outcome: "voluntary_exit",
    outcomeLabel: "Gönüllü çıkış",
    outcomeTone: "warn",
    decisionTag: "D45 · %3 kesinti",
    dateLabel: "16 Ara 2026",
    phaseIndex: 1,
    phaseCount: 3,
    totalWei: 100n * E15,
    paidWei: 20n * E15,
    refundedWei: 776n * E14,
    feeWei: 24n * E14,
    lockedWei: 0n,
    feeBps: 300,
    agreedUnits: 1000,
    vestedUnits: 200,
    noteQuote: "“Aşama 2 başında gönüllü ayrıldım; ödenen 0,02 MON için haklarım kaldı, kalan 0,08 MON'dan %3 kesildi.”",
    phases: [
      { label: "Aşama 1 · Ödendi", amountWei: 20n * E15, status: "paid" },
      { label: "Korumasız iade", amountWei: 776n * E14, status: "refunded" },
      { label: "D45 Kesintisi (%3)", amountWei: 24n * E14, status: "exited_fee" },
    ],
  },
];
