# Share metadata and build verification

- The build header reports only the first seven characters of Vercel's Git SHA. It is omitted when Vercel does not supply a valid full SHA.
- Canonical URLs use the configured HTTPS site origin (`NEXT_PUBLIC_SITE_URL`, with the existing fallbacks); On Vercel, local origins are rejected; Preview uses its own exact deployment host for share images only, not for canonical or alternate URLs. Change the production origin only after the custom domain serves the site.
- Arabic is rooted at `/`, English at `/en`. Route groups provide the right document language and direction in the first HTML. Switching between the root layouts does a full navigation; there is no change to the public route URLs.
- Use the default HTML-limited agent list from Next 15.5, which already includes WhatsApp, Facebook, Twitter and LinkedIn. Inspect the `head` of the actual first HTML response with one of those agents.
- Public photos eligible for a 1200 × 630 preview are rechecked against visibility and read from the bundled demo/journal images or the configured Supabase public catalog bucket. Unsupported or missing photos use the standard Bastah image. Search indexing of English pages is still disabled; multilingual share previews work independently of indexing.
- Account and private data are not included in share metadata. Catalog status checks and purchasing are unchanged.

Suggested checks for Preview: inspect the root, /en, an active stall and an active product in both languages with the WhatsApp user agent. Confirm the header against the deployed Git commit, look for canonical and alternate links, and open the corresponding share image to verify its real dimensions. Verify an unpublished or unknown stall does not return any listing details in metadata.
