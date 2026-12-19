import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from "viem";

/** Custom contract errors → short Turkish explanations shown in toasts and forms. */
const CONTRACT_ERRORS: Record<string, string> = {
  AlreadyVoted: "Bu kademe için zaten oy verdin.",
  VotingClosed: "Oylama penceresi kapandı.",
  VotingOpen: "Oylama hâlâ açık; sonuçlandırmak için pencerenin bitmesini bekle.",
  NotBacker: "Oy vermek için bu projeyi desteklemiş olman gerekiyor.",
  FundingClosed: "Fonlama süresi doldu.",
  TargetReached: "Proje hedefine ulaştı, yeni fon kabul edilmiyor.",
  WrongState: "Proje şu an bu işlem için uygun aşamada değil.",
  NotFounder: "Bu işlemi yalnızca proje kurucusu yapabilir.",
  FounderCannotFund: "Kurucu kendi projesini fonlayamaz.",
  FounderMustBeSender: "Kurucu adresi işlemi gönderen adres olmalı.",
  DeadlinePassed: "Bu kademenin teslim süresi geçti.",
  NotExpired: "Süre henüz dolmadı; iptal edilemez.",
  NothingToRefund: "İade edilecek bir tutar yok (ya da zaten iade aldın).",
  ZeroAmount: "Tutar sıfırdan büyük olmalı.",
  InvalidConfig: "Proje ayarları geçersiz.",
  NonTransferable: "Proje hakları devredilemez (testnet birimi).",
  ReentrancyGuardReentrantCall: "İşlem güvenlik kontrolüne takıldı.",
};

export const FAUCET_URL = "https://faucet.monad.xyz";

/** Best-effort human message for any wallet / RPC / contract error. */
export function explainError(e: unknown): string {
  if (e instanceof BaseError) {
    const reverted = e.walk((x) => x instanceof ContractFunctionRevertedError);
    if (reverted instanceof ContractFunctionRevertedError) {
      const name = reverted.data?.errorName;
      if (name && CONTRACT_ERRORS[name]) return CONTRACT_ERRORS[name];
      if (name) return `Kontrat işlemi reddetti: ${name}`;
      if (reverted.reason) return `Kontrat işlemi reddetti: ${reverted.reason}`;
    }
    if (e.walk((x) => x instanceof UserRejectedRequestError)) return "İşlemi cüzdanda iptal ettin.";
    const text = `${e.shortMessage} ${e.details ?? ""}`.toLowerCase();
    if (text.includes("insufficient funds") || text.includes("insufficient balance"))
      return "Gas için yeterli MON yok. Faucet'ten test MON alabilirsin.";
    return e.shortMessage;
  }
  if (e instanceof Error) return e.message;
  return String(e);
}

export function isInsufficientGas(msg?: string) {
  return !!msg && msg.includes("yeterli MON yok");
}
