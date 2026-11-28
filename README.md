# Mauricio Nader — sitio

The public site of Mauricio Nader, Mexican concert pianist: a summary landing page and one page per task — concerts, booking, lessons, scores, commissions, biography and contact. Domain language and the open terminology are in [CONTEXT.md](./CONTEXT.md); decisions in [docs/adr](./docs/adr).

## Run it

```bash
npm install
npm run dev     # http://localhost:3000 — Spanish at /, English at /en
               # pages: /fechas /programas /clases /partituras /encargos /bio /contacto
npm run build   # production build (also type-checks)
npm run lint
```

## Where things are

| Path | What |
|---|---|
| `content/` | The **types** of the data (dates, programmes, press quotes, scores, videos), plus fixed copy (`bio.ts`, `site.ts`). The data itself is edited in Sanity Studio, and `lib/cms/` fetches and maps it. |
| `lib/cms/` | The only place that knows Sanity's shapes. `index.ts` runs the query, `map.ts` turns it into the types in `content/` (tested in `tests/`). |
| `lib/dictionaries/` | Interface copy and enums, Spanish and English. `en.ts` must have every key of `es.ts` — the build fails otherwise. |
| `components/` | One component per section, each with its CSS Module. Sections that are pages take `as="h1"`. |
| `app/[lang]/*/page.tsx` | One route per task page. The list of pages is `lib/routes.ts`; rewrites and the sitemap read it. |
| `docs/design/information-architecture.md` | Who arrives, the site map, navigation, and the click count of every flow. |
| `app/globals.css` | Tokens and shared primitives, from [docs/design/tokens.md](./docs/design/tokens.md). |
| `docs/design/landing-page.md` | The section-by-section spec. |
| `docs/design/audit-2026-10.md` | Apple / Emil Kowalski design audit of the built site, and the doc drift it found. |
| `docs/research/referencias.md` | The UI research behind each section. |
| `docs/content/` | Where every claim on the page comes from. |
| `site/` | The hand-built v1, kept as the record of what was approved. |

## Editing content

Dates, scores, videos, programmes and press quotes are edited in Sanity Studio at https://mns.sanity.studio/. A publish reaches the live site within a minute, through a Sanity webhook that calls `POST /api/revalidate`. Past dates drop off "próximas" by themselves, because the pages re-render hourly.

`SANITY_REVALIDATE_SECRET` must be set in the Vercel project env and sent as the `x-revalidate-secret` header by the Sanity webhook. Its value is never written in the repo.

Guide for Mauricio (Spanish): [docs/cms/guia-mauricio.md](./docs/cms/guia-mauricio.md).

Operator runbook: [docs/cms/runbook.md](./docs/cms/runbook.md).

What stays in code: the interface copy in `lib/dictionaries/`, the bio and contact details in `content/bio.ts` and `content/site.ts`, and the poster colour of each programme (`TONOS` in `lib/cms/map.ts`).

## CI

`.github/workflows/ci.yml` runs lint, tests, types and build on every push to `master` and every PR. Same steps locally:

```sh
npm run lint && npm test && npx next typegen && npx tsc --noEmit && npm run build
```

`next typegen` must run before `tsc`: `next-env.d.ts` and the route types are generated, not committed.
