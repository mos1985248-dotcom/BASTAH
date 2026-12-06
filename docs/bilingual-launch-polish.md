# Bilingual launch polish

- The demo-stall migration is additive and marks the four known demonstration stalls. Apply the migration to the target database before serving the new application there. The checkout change is an eligibility check before side effects; it does not change prices, payment, order creation or stock handling for real stalls.
- Set `NEXT_PUBLIC_SITE_URL` to the public HTTPS origin, without a path. Vercel deployments can use their stable production domain when no explicit origin is configured. Preview deployments are not indexed.
- `WHATSAPP_NUMBER`, `SUPPORT_EMAIL` and `SUPPORT_SLA_TEXT` are optional public contact settings; empty or unusable values are not rendered.
- `IMAGE_GENERATION_ENABLED` defaults to false. When true, Beginning has a one-time trial of 3 images; Growth, Launch and Prosperity have 25, 50 and 100 images per Riyadh month. The caps are shared between the public cards and the server; the studio, a configured provider and the platform safety switches must still allow generation. The flag is compiled into each build, so a change needs a redeploy. No provider settings or credits are changed by this release.
- Newly generated WebP files contain the disclosure in their pixels so it survives downloads and ordinary product uploads. Existing files are not rewritten.
