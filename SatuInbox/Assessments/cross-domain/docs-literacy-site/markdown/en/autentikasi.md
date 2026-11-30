# Authentication & Password

> Settings · ok · `autentikasi`

This section covers signing in to the app, verifying your email, and recovering access when your password is forgotten or needs changing.

Audience: all roles · Based on: 3 source files · Written 25 Nov 2026 · Not verified against dev-app
## What Authentication is

The sequence of steps that proves you own the account: sign in, verify your email, and recover if the password is forgotten. All of it has to work before the other features can be used.

## Signing in
1. Open the SatuInbox app address.
1. Enter your account identity (email or username) and password.
1. Click **Sign in**. If your organization has more than one workspace, choose the workspace you want.

> **Why signing in can take a few seconds** — After signing in, the app prepares workspace data first (sidebar, conversation list, notifications). This is deliberately shown as a loading page rather than a blank screen, so you know the system is working.

## Email verification

After registering, the account must be verified through a link sent to your email. The verification link has a limited lifetime; if it has expired, request a new link from the verification page.

While the email is unverified, some features are unavailable — including inviting members and connecting channels. Verify first so work is not blocked halfway through.

## Forgot password
1. On the sign-in page, click **Forgot password**.
1. Enter your account email.
1. Open the email you receive and click the reset link.
1. Set a new password, then sign in again.

> **If the email does not arrive** — Check the spam folder first. For security reasons the system does not reveal whether an email is registered — so a missing message does not mean your account does not exist.

If the reset link expires before you use it, repeat the steps from the start: an old link cannot be reactivated. One link works once.

## Changing your password

The password can be changed from account settings as long as you can still sign in. The old password stays valid until the change is successfully saved — so if saving fails, you are not locked out.

After the password changes, sessions on other devices end at their next request. Have the new password ready before changing it from a device that is not yours.

## Inviting new members

| Invitation state | What you can do |
| --- | --- |
| Awaiting acceptance | Resend or revoke the invitation |
| Accepted | The member appears in the list and their role can be changed |
| Expired | Send a new invitation |

A revoked invitation makes the link in the old email stop working. A member who accepts an invitation after it was revoked sees a message that the invitation is invalid.

## Sessions and security
- A session can end on its own once it expires; if that happens, sign in again.
- If your account is deactivated by an Admin, access stops at the next request.
- Never share reset links or invitation links — both work as entry keys.
- Changing a role or removing a member from the organization also ends the related session.

## What is not available yet

> **Soon** — Single sign-on (SSO) and two-factor authentication (2FA) are not available yet. For now, account security depends on password strength and invitation management.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Auth/new-auth-flow/`

## Related pages
- [Roles & Access](peran-akses.md)
- [Organization & API Key](organisasi.md)
- [Notifications](notifikasi.md)

## Possible messages

| Message | When it appears |
| --- | --- |
| Password must be at least 8 characters | The new password is shorter than 8 characters |
| Username or Email is required | The identity field was left empty when signing in |
| Access denied. | Wrong password, or the account is deactivated |
| Username already registered | The username being registered is already taken |
