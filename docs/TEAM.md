# Team & ownership (4 people, web only)

| Kişi | Rol | Sahip olduğu yerler | Issue'lar |
|---|---|---|---|
| **P1 — Görev adamı A** | Contracts & deploy | `contracts/` | #1 C1 · #2 C2 · #3 C3 · #4 C4 |
| **P2 — Frontend** | Ana web deneyimi | `apps/web/src/app/`, `components/` (proje sayfası, liste, portföy) | #5 F1 · #6 F2 · #7 F3 · #8 F4 |
| **P3 — (iOS geliştirici, bugün web)** | Salon & canlı ekran | `apps/web/src/app/join/`, `apps/web/src/app/live/` | #9 L1 · #10 L2 · #11 L3 |
| **P4 — Görev adamı B** | Altyapı, demo, pitch | `apps/web/src/app/api/`, `scripts/`, `docs/`, sunum | #12 B1 · #13 B2 · #14 B3 · #15 B4 |

## Zaman çizelgesi (8 saat)
| Saat | Hedef |
|---|---|
| 0–1 | Kararlar D1–D9 alınır (#1), testnet deploy (#3), web iskeleti çalışır (#5) |
| 1–4 | Paralel geliştirme: proje sayfası, QR katılım, canlı ekran, gas drip |
| 4–6 | Uçtan uca entegrasyon + gerçek testnet akışı (fon → oy → ödeme → hak, red → iade) |
| 6–7 | Hata durumları, prova, gerçek tx hash'leri toplanır |
| 7–8 | Kod dondurma, sunum, 3 tam prova |

## Kurallar
- Kendi klasörün dışındaki dosyalara dokunacaksan önce sahibine yaz.
- ABI değişikliği yalnızca P1'den çıkar; `export-abi.sh` sonrası P2/P3'e haber.
- Kararları (docs/DECISIONS.md) agent değil ekip verir — agent sorar, siz cevaplarsınız.
