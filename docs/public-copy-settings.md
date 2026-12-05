# Public footer and story disclosure

## Optional public footer settings

Leave all four variables empty or unset until the platform owner approves the information for publication. Values are rendered as text; missing fields do not render.

- `SITE_OPERATOR_NAME_AR`: operator name in Arabic.
- `SITE_OPERATOR_NAME_EN`: operator name in English.
- `SITE_OPERATOR_CR_NUMBER`: approved commercial registration number.
- `SITE_OPERATOR_VAT_NUMBER`: approved VAT number.

These variables only affect the footer. They do not modify payment, tax, or registration logic.

## Story images

All 12 files in the current `public/images/story` collection contain an embedded C2PA creation assertion describing them as “Created by Google Generative AI”, with the IPTC digital source type `trainedAlgorithmicMedia`. The AR/EN story pages disclose the source on those exact assets. This is not a claim about other photos, and a replacement image must be reviewed before updating the explicit list in `lib/story-image-provenance.ts`. The disclosure is visible in the page even if the image CDN strips metadata.
