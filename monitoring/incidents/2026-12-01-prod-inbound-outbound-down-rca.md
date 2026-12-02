# RCA — SatuInbox PROD: WhatsApp inbound & outbound mati

- **Tanggal investigasi:** 2026-12-01 09:30 WIB
- **Environment:** PRODUCTION (namespace `default`)
- **Scope:** **HANYA channel WhatsApp.** Channel lain (email, whatsapp-api, instagram) normal.
- **Status:** penyebab teridentifikasi, PERBAIKAN BELUM DITERAPKAN

> **Koreksi penting atas draft pertama RCA ini.** Versi awal menyimpulkan "RabbitMQ mati =
> akar masalah". Itu SALAH dan sudah dibatalkan: user mengonfirmasi channel lain bisa
> inbound/outbound, dan data mendukungnya (722.861 inbound sukses / 30 menit di
> conversation-service). RMQ prod berdiri sendiri di luar cluster-node `satuinbox-dev`;
> `Disconnected from RMQ` di log adalah disconnect sementara yang pulih, bukan pemadaman.

---

## 1. Kronologi (WIB)

| Waktu | Kejadian | Sumber |
|---|---|---|
| 12-01 05:00 | 405 mulai muncul, masih kecil (21 / 30m) | Loki |
| 12-01 07:00 | 405 naik ke 8.398 / 30m | Loki |
| 12-01 07:30 | **145.245 / 30m** — eskalasi tajam | Loki |
| 12-01 08:00 | 342.064 / 30m | Loki |
| 12-01 08:30 | 510.089 / 30m + `ETIMEDOUT` mulai (3.034) | Loki |
| 12-01 09:00 | 514.647 / 30m, ETIMEDOUT 16.213 | Loki |
| 12-01 09:27 | masih berlangsung | Loki |

## 2. Bukti kunci

**Semua akun WA jatuh, tanpa satu pun pulih:**

```
Account channel event logged: DISCONNECTED  -> 12 akun unik
Account channel event logged: CONNECTED     -> 0
connection:"open"                           -> 0
```

**405 tersebar ke 7 edge WhatsApp berbeda:**

| edge | count (2 jam sampel) |
|---|---|
| odn | 455 |
| rva | 452 |
| lla | 437 |
| vll | 428 |
| cln | 422 |
| cco | 420 |
| atn | 386 |

Ini poin diagnostik terpenting. Kalau penyebabnya session/kredensial akun, penolakan akan
konsisten ke endpoint yang sama. Tersebar merata ke 7 edge = **penolakan di level IP/egress**,
bukan masalah akun.

**Indikator jaringan ikut memburuk (per 60 menit):**

```
ENETUNREACH     460.224
ETIMEDOUT     1.035.540
403           1.900.752
ENOTFOUND        3.534
```

## 3. Rantai sebab-akibat

```
Jalur egress prod -> WhatsApp edge terblokir/ditolak (405 dari 7 edge)
        │
        └──> Baileys tidak pernah mencapai connection:"open"  (0 event open)
                │
                ├──> INBOUND mati   (tidak ada stream pesan masuk)
                └──> OUTBOUND mati  (kirim butuh socket yang sama)

Efek turunan: 12 akun DISCONNECTED, channel-service melaporkan
"Account channel with id ... not found" karena status channel stale.
```

Inbound dan outbound **bukan dua masalah** — satu sebab: socket WA tidak pernah terbuka.

## 4. Yang sudah TERBUKTI bukan penyebab

| Kandidat | Status | Bukti |
|---|---|---|
| RabbitMQ mati | ❌ BUKAN | inbound 722.861 / 30 menit sukses di conversation-service |
| DLQ menumpuk sebagai sebab | ❌ BUKAN, akibat | 3.427 DLQ / 30m adalah outbound yang gagal karena socket mati |
| Mongo / auth / feature flag | ❌ BUKAN | error `Authentication required`, `screenshotToInternal` = noise normal |
| Session akun WA (kredensial) | ⚠️ kecil | 7 edge menolak serentak, bukan konsisten ke 1 endpoint |

## 5. Yang belum bisa diverifikasi

- **Tidak ada kubeconfig di host ini** → tidak bisa `describe pod` / lihat event, tidak bisa tes egress dari dalam pod.
- **Retensi Loki ~1 hari** → baseline 405 >24 jam tidak terukur dari log.
- **Tidak ada RabbitMQ / Baileys metrics** → health socket tidak terpantau, hanya dari log.

## 6. Tindakan yang disarankan (urut)

1. **Tes egress dari dalam pod `whatsapp`** — `curl -I https://web.whatsapp.com`. Kalau timeout/405 juga, konfirmasi blokir jaringan (bukan aplikasi).
2. **Cek perubahan IP publik / NAT gateway** prod — apakah IP egress berubah belakangan ini. WA menolak IP datacenter yang dikenal.
3. **Restart pod `whatsapp`** (1 replica) — kalau egress pakai IP dinamis, pod baru bisa mendapat IP yang lolos.
4. **Kalau IP-nya statis dan diblokir:** perlu IP keluar baru untuk instance WA (bukan rebuild aplikasi).
5. **Setelah socket pulih:** replay 3.427 pesan DLQ (cek TTL & duplikat dulu).

## 7. Gap monitoring

Alert `WhatsApp Connection Alert` **FIRING seharian** tapi tidak ada yang eskalasi ke tim.
Tidak ada alert untuk `connection:"open" == 0` per akun, maupun untuk volume 405 per edge.
Tambah: `count_over_time({app="whatsapp"} |= "\"reason\":\"405\"" [10m]) > 100`.
