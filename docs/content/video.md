# Video: titles, descriptions and thumbnails

Status: **proposal, 2026-12-11**. Nothing here is agreed with Mauricio yet. The open questions are in [preguntas-redes.md](preguntas-redes.md). Issue #9, plan 009.

## Why this matters

The YouTube videos are the main proof of his work. The daily sync (`studio/scripts/sync-videos.ts`) shows a synced video with its YouTube title until someone fills *Obra* and *Autor* in the Studio. A title pattern he already half follows would let a later change prefill those two fields.

## Title pattern

His channel already uses one pattern in most uploads, for example:

- `CHOPIN. Polonaise Op. 26 No. 1. MAURICIO NADER, piano. LIVE RECORDING 2010`
- `BRAHMS. Intermezzo Op. 118 No. 2  Mauricio Nader, piano`
- `BEETHOVEN Rondò Op. 51 No. 1. Mauricio Náder, piano`

The proposal keeps that pattern and only makes it regular:

```plaintext
COMPOSITOR. Obra. Mauricio Nader, piano
COMPOSITOR. Obra. Mauricio Nader, piano (en vivo, 2026)
```

- Composer in capitals, then a full stop. The work, then a full stop. Then `Mauricio Nader, piano`.
- The name without the accent, as everywhere on the site (`CONTEXT.md`).
- A live recording adds `(en vivo, año)` at the end, instead of `LIVE RECORDING`.
- His own works start with `MAURICIO NADER.` as the composer, as he does today.

If he agrees, a small follow-up can read the first two sentences in the sync and fill *Autor* and *Obra*.

## Description template

Spanish first, English block after, score link only when a score exists in the store.

```plaintext
{Obra}, de {Compositor}. Mauricio Nader, piano.
{Una línea: dónde y cuándo se grabó, o de qué programa es.}

Partitura: {enlace de la tienda}
Fechas y programas: https://mauricionader.vercel.app/fechas

{Work} by {Composer}. Mauricio Nader, piano.
{One line: where and when it was recorded.}

Score: {store link}
```

Rules from [voz.md](voz.md) apply: one idea per sentence, no invented numbers, no em dashes.

## Thumbnail

One layout, built from the site tokens in `docs/design/tokens.md`:

- Ground `--ink` (#0A0A0A) or a black-and-white still from the video.
- Composer in Archivo 600, uppercase, tracking 0.14em, `--on-dark` (#FAFAF8), top left.
- Work in Anton, uppercase, as large as fits in two lines.
- `Mauricio Nader` in Archivo 500 at the bottom.
- No colour accent, matching the site.

The editable file (Canva or Figma) depends on which tool he or Freddy uses. That is one of the questions.

## Tools

Plan 009 compares at most three tools for his slowest editing step. That step is not known yet, so no comparison is written here. It waits for the interview.

## Not done yet

- Agree the title pattern and description with Mauricio.
- Make the thumbnail file in the tool he uses.
- Compare tools for the slowest step.
- Publish one real video with all of the above and put its URL here.
