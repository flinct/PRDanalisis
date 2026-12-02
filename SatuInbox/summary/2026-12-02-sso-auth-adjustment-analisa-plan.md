# 2026-12-02 — SSO + Adjustment Auth Service: Analisa & Plan

## Status
Analisa + plan selesai. **Tidak ada perubahan kode.** Plan **BLOCKED** pada 4 keputusan PM (K-01..K-04).
Fondasi F-1..F-5 boleh mulai tanpa menunggu.

## Deliverable
- `Assessments/req-sso/sso-auth-adjustment/sso-change-intake-brief.md` (brief, verifikasi kode lengkap)
- `Assessments/req-sso/sso-auth-adjustment/sso-execution-plan.md` (plan bertahap + estimasi + risiko)

## Temuan utama (code-verified, 2 branch: lokal `v2.8.4` + `origin/integration/full-test`)

| Temuan | Bukti |
|---|---|
| Satu jalur login saja | `auth.controller.ts:113` `@Post('login')`; 19 route auth, **0 route SSO** |
| Password wajib | `auth.schema.ts:33-36` `password: string` required |
| Identifier hanya 2 tipe | `LoginIdentifierEnum = {EMAIL, USERNAME}` (`libs/common/src/lib/enums/index.ts:542`) |
| Nol dependency SSO | tidak ada `passport-saml`, `openid-client`, `jose` di `package.json` |
| Nol kode SSO | grep `saml\|oidc\|openid` = 0 hit (hit `sso` = "asso**ciated**", false positive) |
| FE satu provider | `authOption.ts:114-172` hanya `CredentialsProvider` |
| PRD menutup SSO | P1:41,175 · P2:211 · P3:191 · P7:172 — semua out-of-scope |
| P8 bukan SSO | `P8-register-via-lincah.md:29` — "login tetap lokal", D-P8-1 |

## Kesimpulan
SSO = **fitur baru** (additive, cross-cutting, blast radius besar), bukan "adjustment". 4 tabrakan teknis:
`password required` · `emailVerified` gate · lockout berbasis password · session tanpa `loginMethod`.

## Verdict tanggal 20 Des
- Fase 1 fondasi: **bisa** (~32-40 jam)
- Fase 2 spike 1 protokol: **bisa bersyarat** K-01/K-02 dijawab ≤ 8 Des (~48-64 jam)
- GA: **tidak bisa** — total ~160-200 jam (20-25 hari), geser Januari

## 4 keputusan blocking
K-01 protokol (rekomendasi OIDC) · K-02 IdP partner vs per-tenant · K-03 kunci identitas `sub` vs `email` · K-04 auto-provision vs pre-invite

## Risiko tertinggi
**Auto-link by email = account takeover.** Mitigasi: kunci `sub`, auto-link hanya bila email lokal sudah `emailVerified`.

## Tidak diklaim
- gate subscription tidak terlihat di branch lokal `v2.8.4` (ada di `origin/integration/full-test`) → wajib verifikasi ulang di branch implementasi
- tidak ada uji runtime dev/prod
- estimasi jam belum diverifikasi engineering

---

## Transkrip Verbatim

### Turn — User
plan untuk SSO + adjustment auth service (H), analisa juga

### Turn — Assistant
Memverifikasi auth existing di dua branch, menyimpulkan SSO adalah fitur baru (0 kode), menyusun brief + plan bertahap dengan 4 keputusan blocking dan 5 fondasi yang bisa jalan lebih dulu.
