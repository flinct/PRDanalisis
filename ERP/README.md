# ERP Analysis Pack — POV Analis

> Referensi kerja analis (Business/System Analyst) untuk proyek implementasi ERP.
> Bahasa: Indonesia. Dibuat: 2026-11-26. Owner: Dany Christian (PM).
> Status: referensi umum (bukan artefak decision-bearing SatuInbox).

## Isi

| File | Fungsi |
|---|---|
| `01-panduan-fase-erp.md` | Deep-dive per fase implementasi ERP: aktivitas analis, input/output, gate, pitfall |
| `02-rencana-kerja-analis.md` | Planning: timeline, RACI, gate review, jadwal deliverable, effort allocation |
| `templates/T1-requirement-gathering.md` | Template wawancara + requirement log (MoSCoW) |
| `templates/T2-as-is-to-be-process.md` | Template pemetaan proses AS-IS → TO-BE |
| `templates/T3-fit-gap-matrix.md` | Template fit-gap analysis + keputusan solusi |
| `templates/T4-data-migration-mapping.md` | Template mapping data lama → baru + cleansing + rencana mock migration |
| `templates/T5-integration-spec.md` | Template spesifikasi integrasi antar sistem |
| `templates/T6-role-authorization-matrix.md` | Template role & hak akses (RACI + mapping role ERP) |
| `templates/T7-uat-scenario-log.md` | Template skenario UAT + test log + exit criteria |
| `templates/T8-cutover-checklist.md` | Template cutover plan (T-minus) + go/no-go checklist |
| `templates/T9-change-request-log.md` | Template log perubahan pasca sign-off desain |
| `examples/contoh-terisi-order-to-cash.md` | Contoh terisi end-to-end T1–T9 untuk proses Order-to-Cash (data dummy PT Sinar Niaga) + traceability matrix |

## Cara pakai

1. Baca `01-panduan-fase-erp.md` untuk memahami urutan kerja dan tanggung jawab analis per fase.
2. Gunakan `02-rencana-kerja-analis.md` sebagai kerangka perencanaan proyek (sesuaikan skala: 6–9 bulan untuk mid-size, >12 bulan untuk enterprise multi-entitas).
3. Salin template dari `templates/` ke folder proyek tiap kali memulai fase terkait — jangan kerjakan fase tanpa deliverable-nya.
4. Gate di `02` bersifat kualitas: fase berikutnya boleh mulai paralel, tapi **jangan sign-off** sebelum exit criteria terpenuhi.

## Prinsip inti

- ERP = standardisasi proses bisnis, bukan sekadar software. Keputusan fit-gap adalah **keputusan bisnis**, bukan keputusan IT.
- Deliverable analis adalah sumber kebenaran proyek: kalau tidak tertulis, itu asumsi.
- Kustomisasi = biaya seumur hidup (upgrade, maintenance). Ubah proses = biaya adopsi. Keduanya ada harganya — tugas analis mengekspos trade-off-nya, bukan memilihkan secara diam-diam.
