# T1 — Template Requirement Gathering & Requirement Log

> Fase 1. Owner: Analis. Di-review & di-acknowledge: kepala divisi terkait.
> Prinsip: kumpulkan kebutuhan dari **peran eksekusi**, bukan hanya manajer. Setiap requirement punya ID stabil seumur proyek (dipakai di fit-gap, SDD, dan UAT).

## Bagian A — Panduan wawancara (isi sebelum turun ke lapangan)

```
Proyek            : ...
Divisi / Peran    : ... (wawancara per PERAN: mis. staff AR, supervisor AR, kepala finance)
Tanggal & pewawancara: ...
```

**Pertanyaan inti (sesuaikan):**
1. Tunjukkan (bukan ceritakan) bagaimana Anda menangani <transaksi X> hari ini — pakai dokumen asli.
2. Dokumen apa yang Anda terima, dari siapa, dan dalam bentuk apa (email/WA/kertas/sistem)?
3. Output yang Anda hasilkan untuk siapa, dan kapan mereka butuh?
4. Apa yang paling sering salah / terlambat / harus dikerjakan ulang? Berapa kali sebulan?
5. Aturan apa yang harus dipatuhi (approval, batas, format)? Siapa yang memberi pengecualian?
6. Di periode apa beban berlipat (tutup buku, akhir bulan, Lebaran)? Apa yang dikorbankan saat itu?
7. Jika sistem baru hanya bisa memperbaiki SATU hal, apa yang paling mengubah pekerjaan Anda?
8. Proses "tidak resmi" apa yang Anda lakukan agar pekerjaan selesai (spreadsheet pribadi, grup WA, catatan manual)?

## Bagian B — Requirement Log

| ID | Kebutuhan (sebagai solusi, bukan fitur) | Peran peminta | Proses terkait | Aturan bisnis / contoh nyata | Volume & frekuensi | Prioritas (MoSCoW) | Catatan AS-IS / pain point | Status |
|---|---|---|---|---|---|---|---|---|
| REQ-001 | *Contoh: Sistem harus memblokir invoice dengan harga di bawah harga dasar tanpa approval supervisor* | Staff AR | Order-to-Cash | Disc >10% butuh approval manager; contoh INV-2026-1021 | ±40 invoice/hari, puncak tgl 25–30 | Must | Saat ini dikontrol manual oleh Pak Budi | Terkumpul |
| REQ-002 | | | | | | | | |

**Konvensi:**
- Prioritas: **Must** (go-live gagal tanpanya) / **Should** (penting, boleh hypercare) / **Could** (gelombang 2) / **Won't** (dicatat, ditolak dengan alasan).
- "Kebutuhan" ditulis sebagai hasil yang dibutuhkan bisnis, bukan permintaan fitur spesifik ("harus ada tombol X") — itu dibahas di fit-gap.
- Status: Terkumpul → Divalidasi (user) → Di-review (analisis) → Masuk fit-gap.

## Bagian C — Katalog dokumen & laporan eksisting

| Dokumen/laporan | Pemilik | Dipakai untuk | Frekuensi | Masuk lingkup migrasi/ERP? |
|---|---|---|---|---|
| *Contoh: Laporan stok gudang harian (Excel)* | Kepala gudang | Monitoring stok minimum | Harian | Ya — jadi laporan standar ERP |
| | | | | |

## Bagian D — Pain point terprioritas

| No | Pain point | Dampak (waktu/biaya/kesalahan) | Usulan penanganan (proses baru / ERP) | Masuk requirement? |
|---|---|---|---|---|
| 1 | | | | (REQ-xxx / tidak) |
