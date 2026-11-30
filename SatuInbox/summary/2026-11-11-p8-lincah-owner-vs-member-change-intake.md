# Summary — P8 Lincah: Owner vs Member Analisa + Change Intake Brief

> **Tanggal:** 2026-11-11
> **Tipe tugas:** PRD Analysis + Change Intake (Phase 0)
> **Domain:** Auth — P8 Register via Lincah (OP WP #5125, Epic #5089)
> **Status:** Brief Scoped (aligned user), menunggu align PM/Lincah/Tech Lead sebelum patch PRD

---

## Request
User detailing WP #5125 (P8 Register via Lincah). Minta analisa perbedaan **owner vs member** saat login/register via akun Lincah:
- login owner (seller utama Lincah) vs member (member seller Lincah)
- member login tapi owner belum pernah login SatuInbox
- register new as owner vs as member

## Temuan Analisa
- PRD P8 current (`PRD/Auth/new-auth-flow/P8-register-via-lincah.md`, v0.1 Draft): Lincah = **register-only owner, IdP flat** (D-P8-1 login tetap lokal; P8-N5 dedup berbasis email saja).
- **Login via Lincah tidak eksis** → tidak ada beda owner/member di login (semua lokal P1).
- **Register member via Lincah tidak didukung** (§1.2 Non-Tujuan). Bug laten: member-seller register via Lincah → P8-N5 bikin company baru → **salah jadi owner tenant terpisah** (org Lincah pecah).
- **Edge "member tanpa owner terdaftar":** tenant belum ada → PRD belum cover (gap + risiko utama).

## Keputusan User (2026-11-11)
1. **Arah:** perluas P8 — Lincah kirim `role`+`org`; member-seller **auto-join tenant owner** (dedup berbasis `lincahOrgId`); kontrak OAuth diperluas.
2. **Edge member tanpa owner:** **TOLAK** "Owner organisasi belum mendaftar" (tenant-owner-first).
3. Login SSO penuh tetap **out-of-scope** (D-P8-1 dipertahankan).

## Artefak Dihasilkan
- `Assessments/auth/p8-lincah-role-org-mapping/p8-lincah-role-org-mapping-change-intake-brief.md` (v1.0, Scoped) — Phase 0 brief. Change class: BEHAVIOR_CHANGE + ADDITIVE. Routing: PATCH P8. 6 blocking OQ (OQ-01 kontrak OAuth role+org = blocker inti).

## Langkah Berikut
1. ~~Patch `P8-register-via-lincah.md`~~ ✅ **Selesai (v0.2, 2026-11-11).**
2. ~~Bahas + resolve OQ~~ ✅ **Selesai — OQ-02..07 locked ke D-P8-7..10; hanya OQ-01 (kontrak Lincah) OPEN.**
3. Align tim Lincah atas OQ-01 (kontrak OAuth: `org_id`+`role`+`email_verified` ter-signed) — satu-satunya blocker tersisa.
4. Assessment Report impact (owner-ceiling P3, provisioning member, trust boundary role, org-dedup race).
5. QA pre-implementation review (regression P1/P2/P3).

## Keputusan OQ (user 2026-11-11) → D-P8-7..10
- **OQ-P8-1** kontrak Lincah → prioritas ke tim Lincah (🔴 OPEN, blocker eksternal).
- **OQ-P8-2** email_verified absen → **fallback D2** (D-P8-7).
- **OQ-P8-7** role absen → **tolak, jangan auto-owner** (D-P8-7).
- **OQ-P8-8** role default member → **map identifier role Lincah bila ada, else default `Agent`** (D-P8-8).
- **OQ-P8-9** join saat belum bayar → **tahan sampai paid/ACTIVE** (D-P8-9).
- **OQ-P8-10** → **1 company = 1 org sekarang (1:1)**; roadmap **1 company multi-org** fase lanjut (D-P8-10).
- **OQ-P8-4/5/6/11/3** → sesuai rekomendasi (simpan subject buang token; lanjut pending; consent Lincah cukup; one-shot no-sync; mobile nanti).

## PRD v0.2 — Perubahan Diterapkan
- Header v0.1→v0.2, source + link Change Intake Brief.
- §0 ringkasan + §1 tujuan/non-tujuan: role+org mapping, member auto-join, tolak member tanpa owner.
- Requirement baru **P8-N11..N15** (role mapping, auto-join, tolak, org-dedup, fallback role absen); perluas N2 (scope OAuth role+org ter-signed).
- Keputusan locked **D-P8-4/5/6**; protected **R8-6** (owner-ceiling).
- Flow mermaid: percabangan owner vs member + tolak.
- §4 data (`auth.lincahRole`, `company.lincahOrgId`) + dedup A/B/C per role.
- §5 RBAC owner-ceiling member; §6 dependency P3; §7 impact MEDIUM-HIGH→**HIGH**.
- Acceptance 11-16; OQ-P8-7..11; Out-of-scope (member via Lincah kini IN-SCOPE); traceability; reviewer notes.

## Governance
- Phase 0 brief dibuat sebelum patch PRD (non-bypassable ✓).
- Belum sentuh PRD/implementasi — hanya analisa + brief.
