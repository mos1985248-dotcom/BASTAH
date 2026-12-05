# Public support rollout

The shared public form is available at `/support` and `/en/support`, and in Munira. Apply only the additive support-ticket migration to an isolated test database first. It preserves existing guest email tickets and does not alter orders, checkout or inventory.

- Keep optional `SUPPORT_SLA_TEXT`, `SUPPORT_EMAIL` and `WHATSAPP_NUMBER` blank until approved. An empty value is not shown.
- Intake requires the existing shared Redis service in production. Use a separate staging Redis and set a dedicated `SUPPORT_RATE_LIMIT_SECRET` when rolling out.
- Email tracking is off by default. To enable after approval, configure `SUPPORT_TRACKING_EMAIL_ENABLED=true`, `SUPPORT_TRACKING_SECRET` (server-only, at least 32 random characters), a verified `SUPPORT_EMAIL_FROM` and a server-only `RESEND_API_KEY`. This adapter uses the [Resend send-email API](https://resend.com/docs/api-reference/emails/send-email). Use approved staging recipients before enabling a production sender.
- Mobile contacts can receive a response via approved manual channels, but automated mobile tracking is not enabled; no SMS channel was selected or connected. Reply notifications for logged-in users remain in-app. Automatic guest email reply notices require verified email ownership and the enabled sender.
- The tracking endpoint requires proof of contact ownership: request by ticket reference and email, redeem a short-lived code once, and return only public replies. Never display an internal note, transcript, contact field, or identity in a tracking response.
