# Self-hosted mail readiness

Tregtari360 uses self-hosted SMTP only. Resend and other external email SaaS transports are intentionally unsupported. Keep app mail disabled until a sending IP can deliver signed messages to external recipients and the required DNS records have propagated.

## Per-site identity

Give each marketplace site its own mail subdomain and SMTP identity rather than sharing its sender domain with another application. A suitable layout is:

- Mail host: `mail.tregtari360.ergys.dev`
- Sender: `Tregtari360 <no-reply@mail.tregtari360.ergys.dev>`
- DKIM selector: `t360` at `t360._domainkey.mail.tregtari360.ergys.dev`
- SPF TXT at `mail.tregtari360.ergys.dev`: `v=spf1 ip4:<sending-ipv4> -all`
- DMARC TXT at `_dmarc.mail.tregtari360.ergys.dev`: start with `v=DMARC1; p=none; aspf=s; fo=0` and tighten after monitoring

Do not add TXT records to `tregtari360.ergys.dev` when that name uses a wildcard CNAME for the website: a TXT record at the same name can displace the CNAME and take the site offline. Put mail policy records on the mail subdomain instead.

The submission account must be limited to that site's sender domain. A shared mail server can support multiple sites with separate accounts and a sender-dependent restriction, but one site must never be allowed to send as another site's domain.

## Sending IP requirements

Outbound direct SMTP requires an IP that its owner and the receiving mail systems accept:

1. A stable IPv4 address controlled by the mail host, preferably with matching IPv6 if available.
2. A reverse DNS PTR record such as `mail.ergys.dev` that resolves back to the same address.
3. Permission from the network operator or hosting provider to send outbound SMTP directly.
4. Confirmed external delivery tests, including Gmail and another major provider, using a signed message.

A consumer connection without a mail-enabled static IP or PTR can host local mailboxes while still being rejected for direct outbound delivery. Do not work around recipient rejections with an external email SaaS; use a mail-capable VPS or provider-approved static IP and keep all mail components self-hosted.

## Application configuration

Set these values only after the SMTP service and DNS are ready:

- `EMAIL_FROM`: the full sender name and address from the site mail subdomain.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`: the dedicated per-site submission account.
- `SMTP_SECURE=0` for STARTTLS submission, or `SMTP_SECURE=1` only when the endpoint uses implicit TLS.
- `SMTP_IGNORE_TLS=0`: the default and required production setting. The application requires STARTTLS when implicit TLS is not used. `SMTP_IGNORE_TLS=1` is only for an explicitly trusted private network and must not be the default.

Store credentials outside Git in mode-600 files or the deployment secret manager. Use a dedicated account for each site and rotate its password after any exposure.

## Final launch gate

1. Send a test through the exact production SMTP connection and confirm SPF, DKIM and DMARC results at an external mailbox.
2. Confirm registration verification and password-reset links open the HTTPS production origin and expire correctly.
3. Configure production and preview environments consistently without placing test credentials in preview.
4. Set `REQUIRE_VERIFIED_EMAIL=1` and `PRODUCTION_LOCKDOWN=1`, redeploy and confirm `/api/me` reports `emailEnabled: true` and `requireVerified: true`.
5. Run `npm run preflight` against the live PostgreSQL configuration and run `T360_SITE_URL=https://tregtari360.ergys.dev node deploy/acceptance.cjs` without the staging no-mail switch.
6. Test verification, reset and login on desktop and mobile before opening real transactions.

Until this gate passes, leave `EMAIL_FROM` and all SMTP keys empty and keep `REQUIRE_VERIFIED_EMAIL` and `PRODUCTION_LOCKDOWN` unset.
