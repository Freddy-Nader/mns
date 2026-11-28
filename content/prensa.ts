// Types only. The data lives in Sanity (docs/adr/0007-sanity-cms.md) and is mapped in lib/cms/map.ts.
// Verbatim, in the original language, on both language versions of the site
// (ADR-0002). "Náder" stays when the source prints it. Sources and the
// trimming of the first quote: docs/content/prensa.md.

export type Cita = {
  texto: string;
  /** Language the quote is in — set on the element for screen readers. */
  idioma: "es" | "en";
  medio: string;
  anio?: number;
  pais: { es: string; en: string };
};
