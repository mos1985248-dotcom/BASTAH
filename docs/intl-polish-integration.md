# International polish — integration checkpoint

- Working branch: `fix/intl-and-polish`, based on the latest product ticket design.
- Group 1 remains in progress: shared presentation-only numbers, Arabic counts, carrier-neutral shipping wording and selected neutral copy are implemented.
- English pages exist in `feature/bastah-unified-release` but not in this working branch. The branches diverged from a common ancestor, and both contain overlapping changes to product cards, pricing and home components.
- Do not replace whole files or overwrite either branch. Review the full diff, reconcile overlapping components in an isolated merge, preserve the current ticket design and use the same locale-formatting helpers for both versions.
- Review English navigation, including support links: link to an actual English route when available; otherwise omit the language label or remove the link if it is inappropriate.
- Do not change checkout amounts, production data, authentication or payment settings to resolve copy issues.
- The dedicated validation workflow runs lint, TypeScript, international formatting tests and existing Daftari unit/regression tests without production credentials. Existing access, checkout and security workflows still need successful results on the final integration commit.
- Do not mark group 1 complete or move to group 2 until the integrated English copy review and quality gates pass.
