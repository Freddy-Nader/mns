// Types only. The data lives in Sanity (docs/adr/0007-sanity-cms.md) and is mapped in lib/cms/map.ts.
import type { Txt } from "@/lib/i18n";

export type ProgramaSlug = string;

export type Programa = {
  slug: ProgramaSlug;
  /** Proper noun, written exactly as he styles it. Translated only for the concerto list. */
  nombre: string | Txt;
  /** His own subtitle, kept in its original language. */
  subtitulo?: string | Txt;
  descripcion: Txt;
  /** Composers, surname only, in programme order. */
  obras: string[];
  formato: "recital" | "orquesta" | "charla";
  /**
   * Poster ground in the grid — a designer's choice, not data. Set so that no
   * two ink posters touch in the four-column wall.
   */
  tono: "ink" | "paper" | "grey";
};
