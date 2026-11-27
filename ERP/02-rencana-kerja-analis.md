# Rencana Kerja Analis — Proyek Implementasi ERP

> Versi 1.0 (2026-11-26). Asumsi: perusahaan mid-size, 1 produk ERP, 6–9 bulan, tim inti: PM, analis (1–2), konsultan/vendor ERP, key user per divisi (finance, penjualan/gudang, pembelian, HRD).
> Template planning — sesuaikan angka dengan skala nyata proyek.

## 1. Timeline fase (referensi)

```mermaid
gantt
    title Implementasi ERP — 8 bulan (referensi mid-size)
    dateFormat  YYYY-MM-DD
    axisFormat  %b
    section Tata Kelola
    F0 Inisiasi & Perencanaan      :f0, 2026-01-05, 21d
    section Analisis
    F1 Discovery & Requirement     :f1, after f0, 35d
    F2 TO-BE & Fit-Gap             :f2, after f1, 35d
    Design Sign-off Gate           :milestone, after f2, 0d
    F3 Desain Detail (SDD)         :f3, after f2, 28d
    section Build & Data
    F4 Build gelombang 1 (Fin)     :f4a, after f3, 35d
    F4 Build gelombang 2 (SCM)     :f4b, after f4a, 35d
    F5 Migrasi mock 1-2            :f5a, after f3, 49d
    F5 Migrasi mock 3 + final load :f5b, after f5a, 21d
    section Validasi
    F6 SIT                         :f6a, after f4a, 21d
    F6 UAT                         :f6b, after f6a, 21d
    UAT Sign-off Gate              :milestone, after f6b, 0d
    F7 Training, SOP, Cutover plan :f7, after f6a, 35d
    section Go-Live
    F8 Cutover & Go-Live           :f8, after f7, 14d
    F9 Hypercare                   :f9, after f8, 56d
```

Catatan pola kerja: **aktivitas boleh paralel, sign-off harus berurutan.** Build gelombang 2 boleh mulai saat UAT gelombang 1, tapi Fase 2 tidak boleh dianggap "selesai" sebelum fit-gap matrix 100% berstatus diputuskan.

## 2. RACI per deliverable

R = mengerjakan, A = accountable (tanda tangan), C = dikonsultasikan, I = diinformasikan.

| Deliverable | Analis | PM | Key User | Vendor ERP | Sponsor |
|---|---|---|---|---|---|
| Project charter & scope | R | A | C | C | A(sign) |
| Requirement log (T1) | **R/A** | I | C | I | I |
| Peta AS-IS / TO-BE (T2) | **R/A** | I | C | C | I |
| Fit-gap matrix + keputusan (T3) | **R** | A | C | C | A(keputusan gap besar) |
| Solution Design Document | **R/A** | C | C | R(konfigurasi) | I |
| Data mapping & migrasi (T4) | **R/A** | I | R(cleansing) | R(load) | I |
| Integration spec (T5) | **R/A** | I | C | R(build) | I |
| Role matrix (T6) | **R** | A | C | R(setup) | I |
| UAT skenario & sign-off (T7) | **R** | A | R(exec) | C | I |
| Cutover plan & go/no-go (T8) | R | **A** | C | C | A(final go) |
| CR log (T9) | **R/A** | C | C | C | I |

## 3. Jadwal deliverable analis & gate review

| Minggu proyek | Deliverable | Gate |
|---|---|---|
| W1–W3 | Project charter, scope statement, RACI | Charter sign-off sponsor |
| W4–W9 | Requirement log v1, peta AS-IS, pain point | Acknowledge kepala divisi |
| W10–W15 | Peta TO-BE, fit-gap matrix lengkap + estimasi | **Gate A: Design sign-off** |
| W16–W20 | SDD per modul, functional spec, T4/T5/T6 | Review 3 sisi (bisnis/dev/PM) |
| W21–W35 | CR log aktif, review build per gelombang, smoke test | Smoke test gelombang lolos |
| W24–W35 | Mock migration 1–3 + validation report | **Gate B: Data readiness** (reconciliasi COCOK) |
| W36–W41 | Test plan, skenario UAT, test log, defect triage | **Gate C: UAT sign-off** |
| W42–W47 | Materi training, SOP baru, cutover plan, checklist | Cutover plan review steering |
| W48–W49 | War room log, reconciliasi final, go/no-go | **Gate D: Go-live** |
| W50–W57 | Hypercare issue log, post-implementation review | Exit hypercare |

## 4. Definisi gate (kriteria objektif)

| Gate | Lolos jika | Jika tidak lolos |
|---|---|---|
| **A — Design sign-off** | Fit-gap 100% berstatus "diputuskan"; estimasi kustomisasi dalam anggaran; TO-BE di-paraf key user | Perpanjang Fase 2 — JANGAN mulai build |
| **B — Data readiness** | Mock migration terakhir: 0 error data kritis; reconciliasi sub-ledger COCOK; data open transaksi lengkap | Perbaiki cleansing + ulang mock; go-live bergeser |
| **C — UAT sign-off** | Skenario kritis 100% lulus; 0 defect tinggi terbuka; sisa temuan = post-go-live backlog berpemilik | Perpanjang UAT / perbaiki; jangan nego definisi "kritis" di menit akhir |
| **D — Go-live** | Checklist T8 terpenuhi ATAU pengecualian tertulis sponsor + mitigasi | Aktifkan rollback plan / geser tanggal |

## 5. Alokasi effort analis (panduan)

| Fase | % effort analis | Fokus dominan |
|---|---|---|
| Fase 1 | 25% | Wawancara, dokumentasi AS-IS |
| Fase 2–3 | 30% | Fit-gap, SDD (blok effort terbesar — jangan diremehkan) |
| Fase 4–6 | 25% | Review build, CR log, UAT |
| Fase 5 (sejajar) | (termasuk di atas) | Data mapping validasi |
| Fase 7–8 | 15% | SOP, training, cutover |
| Fase 9 | 5% | Review manfaat, serah terima |

Aturan praktis: satu analis menangani maksimal **2 modul inti** (mis. Finance + SCM) dalam proyek mid-size. Lebih dari itu, tambah analis — bukan tambah jam lembur.

## 6. Ritme kerja mingguan (tata kelola)

- **Harian (selama cutover/hypercare):** standup 15 menit, update issue log.
- **Mingguan:** forum proyek 60–90 menit — status deliverable, keputusan gap yang menggantung, risiko baru, CR masuk.
- **Per gelombang/demi gate:** review formal dengan steering committee.
- **Aturan keputusan:** keputusan gap yang memengaruhi biaya/proses lintas divisi = wewenang sponsor; selebihnya = wewenang PM + kepala divisi. Semua keputusan masuk CR log (T9) dalam 1x24 jam.

## 7. Daftar risiko proyek yang harus dipantau analis

| Risiko | Deteksi dini | Mitigasi |
|---|---|---|
| Scope creep | CR masuk >5/minggu atau >10% effort estimasi | Gelombang 2, tolak dengan data fit-gap |
| Data kotor | Mock 1 error rate >5% | Mulai cleansing sejak Fase 1, bukan Fase 5 |
| Key user tidak tersedia | Wawancara/UAT sering dibatalkan | Kontrak waktu key user di charter (mis. 2 hari/minggu) |
| Kustomisasi meledak | Gap kustomisasi >30% total requirement | Renegosiasi proses TO-BE, prioritaskan ulang |
| Adopsi rendah | Kehadiran training <80%, keluhan "pakai cara lama saja" | Libatkan user sejak Fase 1, SOP + quick card, monitoring pemakaian pasca go-live |
| Vendor over-promise | Fit claim tidak terbukti saat workshop | Wajibkan demo skenario nyata perusahaan per gap besar |
