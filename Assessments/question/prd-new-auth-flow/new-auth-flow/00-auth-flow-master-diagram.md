# Auth & Subscription — Master Flow Diagram (P1–P8)

> **Artifact:** Master flow diagram auth + subscription SatuInbox (1 diagram besar, tidak dipecah).  
> **Path:** `PRD/Auth/new-auth-flow/00-auth-flow-master-diagram.md`  
> **Sumber:** `00-index-dependency-map.md` + P1–P8 (code-verified BE v2.7.0) + canvas `auth.pen`.  
> **Tanggal:** 2026-11-06 | **Status:** Draft (PRE-BRIEF).  
> **Changelog:** 2026-11-09 — Sync TRD→PRD (lihat `CHANGELOG-sync-2026-11-09.md`): MUV A-13 follow-up (PM 2026-11-09) dedup per PLATFORM (`platformId`), bukan per channel — menggantikan entri 2026-11-06 di bawah; `terminated` sudah tidak ada (suspended = final); route subscription = `/settings/subscriptions/*` (OQ-6, PM 2026-11-09); OQ-P7-4/OQ-P7-5 RESOLVED. Status tetap Draft (PRE-BRIEF). 2026-11-06 — OQ-NEW-A13 (A-13, MUV unique visitor) RESOLVED — Rule A (PM): dedup per channel, dijumlah lintas channel **[HISTORIS — DIGANTI 2026-11-09: per platform]**. 2026-11-06 — OQ-P3-5 RESOLVED (PM, LOCKED NO). Konflik OPEN di bawah diperbarui.  
> **Render:** label node dipecah multi-baris (`<br>`) agar teks TIDAK terpotong di dalam box.  
> **🔎 Versi zoomable interaktif (pan + zoom + legenda + blocker, 1 file self-contained):** [**Buka `00-auth-flow-master-diagram.html`**](./00-auth-flow-master-diagram.html)  
> _Klik link di atas dari VSCode / Obsidian / editor (buka di browser). Di sebagian viewer markdown, link lokal tak bisa diklik — kalau begitu, double-click file `00-auth-flow-master-diagram.html` langsung di folder._

---

## Diagram

> Tampilan utama = gambar hasil render **mermaid-cli** (node auto-fit, teks TIDAK terpotong). Untuk zoom/pan interaktif buka `00-auth-flow-master-diagram.html`. Sumber Mermaid ada di bagian collapsible paling bawah.

_(gambar diagram tidak ikut ter-embed di .docx — lihat sumber Mermaid di bawah)_

> Gambar di atas = PNG (`./00-auth-flow-master-diagram.png`). Versi vektor tajam: `./00-auth-flow-master-diagram.svg`. Zoom/pan interaktif: buka `./00-auth-flow-master-diagram.html` di browser.  
> Jika gambar tidak tampil (viewer memblok local image), buka file PNG/HTML langsung dari folder.

---

## Legenda (keterangan node)

| Node | Arti lengkap | Sumber |
|---|---|---|
| D1 Register email saja | Register step-1 **email only** (bukan 5 field lama) | P2-N2 |
| D2 Verifikasi email 48 jam | Link verifikasi 48 jam, resend throttled, **tidak auto-login** | P2-N11 |
| D3 Lengkapi Profil | username + password + nama usaha + **jenis usaha** (enum 18) | P2-N8 |
| complete registration | `POST /auth/complete-registration` — **BELUM ADA di BE (blocker B1)** | P2-N1 |
| APPROVED langsung | non-custom **skip approval TOTAL** (D-P2-1); gating pindah ke subscription | P2-N9 |
| OAuth Lincah | `authorize` + `callback` (state+PKCE); email_verified → skip D2 | P8-N2 |
| role subset owner? | **owner-ceiling**: role member ⊆ permission owner | P3-N1 |
| Gabung Organisasi | member set fullName + username + password via token | P3-N3 |
| Aktifkan Channel | WA Web terkunci + pilih 1 channel (canvas `I7PVC`) | P4-N10 |
| Add-on opsional | member / channel / akun channel (canvas `pjtSY`), skippable | P4-N10 |
| D5 Widget APIBayar | metode bayar **di dalam widget** (SatuInbox tak build UI metode) | D-P4-1 |
| Subscription state? | gating via JWT claim + cache (zero-perf) | P5-N1/N2/N12 |
| Force /settings/subscriptions/* | semua route diblok kecuali /settings/subscriptions/* + logout | P5-N1 (route = `/settings/subscriptions/*`, OQ-6 PM 2026-11-09) |
| expired owner | owner (`company.owner.userId`) tetap bisa login → force bayar | P5-N3/D-P5-1 |
| Force-logout member | member non-owner di-logout + blok; butuh `reactivateOrganizationMembers` (BARU) | P5-N5/D-P5-1 |
| Login gate | `isActive && emailVerified && !locked`; lockout 5x/15m | P1 R1-3/R1-4 |
| Bootstrap /me | re-validate sesi saat masuk shell | P1-N2 |
| Refresh + reuse-detect | token lama dipakai ulang → revoke semua sesi | P1-N1 |
| Contact CS gate | entry custom → CS/superadmin toggle `kybUnlocked` | P6-N2/N3 |
| Custom package REPLACE | tier B2C CANCELLED → custom package per-company aktif | P6-N4 |
| Ganti email | konfirmasi ke email **lama** dulu, baru verifikasi email **baru** | P7-N1 |

---

## Jalur utama (ringkas)

1. **Daftar** (email / Lincah / invite) → **complete-registration** → non-custom **APPROVED langsung**.
2. **Pilih paket + channel + add-on + bayar** (P4) → subscription **ACTIVE**.
3. **Gating (P5)** = gerbang tunggal masuk app. Belum bayar / expired → **force /settings/subscriptions/*** (OQ-6 PM 2026-11-09). Tidak ada route lolos.
4. **Custom** → jalur KYB (P6), approval human, custom package REPLACE tier.
5. **Login** existing → gate → gating P5. **Session/recovery** = jalur samping.

## Konflik / blocker OPEN (dari PRD, bukan karangan)

- **B1** — endpoint `complete-registration` belum ada → register baru (P2+P8) tak jalan.
- ~~**OQ-P3-5**~~ — RESOLVED (PM 2026-11-06, LOCKED NO): tenant never-subscribed TIDAK boleh invite member; invite butuh subscription ACTIVE.
- **OQ-P8-1** — kontrak OAuth Lincah belum ada → P8 tak bisa freeze.
- **reactivateOrganizationMembers** — komponen BARU wajib; tanpa itu member hilang permanen setelah tenant bayar lagi.

---

## Sumber Mermaid (collapsible — JANGAN dipakai sebagai tampilan utama, bisa terpotong saat live-render)

> ⚠️ Live-render Mermaid di viewer markdown kadang salah ukur node → teks terpotong. Tampilan resmi = SVG/PNG di atas. Blok ini hanya sumber untuk re-generate.  
> Re-render: `npx -y @mermaid-js/mermaid-cli -i <file.mmd> -o 00-auth-flow-master-diagram.svg -t dark -b "#0f1115"`

<details><summary>Lihat sumber Mermaid</summary>

```mermaid
flowchart TD
    START([Buka SatuInbox]) --> ENTRY{Punya<br/>akun?}
    ENTRY -->|Sudah| LOGIN
    ENTRY -->|Belum| REG{Jalur<br/>daftar}
    subgraph REGISTER["REGISTER - 3 jalur"]
        direction TD
        REG -->|Email P2| R1["D1 Register<br/>email saja"]
        REG -->|Lincah P8| LC["OAuth<br/>Lincah"]
        REG -->|Invite P3| INV["Email<br/>undangan"]
        R1 --> R2["D2 Verifikasi<br/>email 48 jam"]
        R2 --> D3
        LC --> LCV{"email<br/>verified?"}
        LCV -->|ya| D3
        LCV -->|tidak| R2
        INV --> M1{"role subset<br/>owner?"}
        M1 -->|tidak| MX["Tolak<br/>invite"]
        M1 -->|ya| M2["Gabung<br/>Organisasi"]
        D3["D3 Lengkapi<br/>Profil"] --> COMP["complete<br/>registration"]
        COMP --> CUST{"Custom?"}
        CUST -->|non-custom| APPR["APPROVED<br/>langsung"]
        CUST -->|custom| KYBIN["ke KYB<br/>P6"]
    end
    LCV -->|sudah terdaftar| LOGIN
    APPR --> P4
    M2 --> GATE
    KYBIN --> KYB
    subgraph SUBSCRIBE["SUBSCRIBE - P4"]
        direction TD
        P4["D4 Pilih Paket<br/>+ span-time"] --> CHAN["Aktifkan<br/>Channel"]
        CHAN --> ADDON["Add-on<br/>opsional"]
        ADDON --> PAY["D5 Widget<br/>APIBayar"]
        PAY --> PAID{"Bayar<br/>lunas?"}
    end
    PAID -->|belum| P4
    PAID -->|ya| GATE
    subgraph LOGINFLOW["LOGIN - P1"]
        direction TD
        LOGIN["Login<br/>id + password"] --> LG{"Lolos<br/>gate?"}
        LG -->|5x gagal| LOCK["Locked<br/>15 menit"]
        LG -->|akun nonaktif| BLK["Blokir<br/>login"]
        LG -->|ok| BOOT["Bootstrap<br/>/me"]
    end
    BOOT --> GATE
    subgraph GATING["GATING - P5"]
        direction TD
        GATE{"Subscription<br/>state?"}
        GATE -->|never subscribe| FORCE["Force<br/>/settings/subscriptions/*"]
        GATE -->|AKTIF &gt;10h| APP["Akses<br/>app"]
        GATE -->|AKTIF &lt;10h| APPB["App +<br/>banner H-10"]
        GATE -->|expired owner| FORCE
        GATE -->|expired member| MLO["Force-logout<br/>member"]
    end
    FORCE --> P4
    subgraph CUSTOM["CUSTOM MODE - P6"]
        direction TD
        KYB["Contact<br/>CS gate"] --> KYBF["Form KYB<br/>legal"]
        KYBF --> KR{"Approval?"}
        KR -->|tolak| KJ["REJECTED<br/>+ resubmit"]
        KR -->|setuju| KA["Custom package<br/>REPLACE"]
        KJ --> KYBF
    end
    KA --> APP
    subgraph SESSION["SESSION - RECOVERY - P1 / P7"]
        direction TD
        APP --> SX{"Access<br/>expired?"}
        SX -->|ya| REF["Refresh +<br/>reuse-detect"]
        REF -->|token lama| REV["Revoke<br/>semua sesi"]
        REF -->|valid| APP
        APP --> SM["Session mgmt<br/>logout device/all"]
        APP --> RP["Lupa password<br/>reset 30m"]
        APP --> EC["Ganti email<br/>konfirm lama lalu baru"]
    end
```

</details>
