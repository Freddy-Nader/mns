# Content moves to Sanity

Follows [ADR-0005](./0005-nextjs.md), which left open how Mauricio would edit content himself.

Every date, score, video and press quote lives in TypeScript files in `content/`, so publishing a concert needs a developer and a push. Mauricio is a concert pianist and not technical, and he has to be able to add a date from his phone without help. ADR-0005 listed the options, cheapest first: a git-based editor over the same files, a Google Sheet read at build time, or a hosted CMS. This decision picks one.

## Decision

- **Sanity**, free plan, dataset `production` (public). The Studio lives in `studio/` as its own package and is deployed to `*.sanity.studio`, so the site build never bundles it.
- **What is in the CMS**: dates (fechas, including masterclasses and courses), scores, videos, programmes, press quotes, and a few store and channel numbers (Ajustes). The rule is that **what changes over time goes in the CMS, and design and fixed copy stay in code** (dictionaries, bio, contact details, lesson offers, poster colours).
- **Why Sanity over Keystatic**: Keystatic had no release since December 2025 and has an open report of a blank admin on Next 16 with Turbopack. Sanity gives Mauricio Google login with the Gmail he already uses, a phone-friendly editor, references with thumbnails (a score points to its video, issue #6), and webhooks so a change is published in minutes.
- **Language**: everything Mauricio sees in the Studio is in Spanish. English free text is optional in the forms and falls back to Spanish, as ADR-0002 says.
- The site reads Sanity only through `lib/cms/`, which maps Sanity documents to the existing types in `content/`.

## Consequences

- Content no longer lives in Git, and the site fetches it at render time.
- The free plan's dataset is public, so **nothing private may ever be stored in Sanity** (no student data, no drafts of social posts).
- Exit path: swapping CMS means rewriting `lib/cms/`, not the components.
- The free-plan limits as of 2026-11 (20 seats, 10,000 documents, 250k API requests per month) are far above what this site needs.
- The Studio schema field names are a contract with the data migration and with the site's query and mapping. Renaming a field means changing all three.
