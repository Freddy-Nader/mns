// Types only. The data lives in Sanity (docs/adr/0007-sanity-cms.md) and is mapped in lib/cms/map.ts.
import type { Txt } from "@/lib/i18n";
import type { ProgramaSlug } from "./programas";

/**
 * How a person gets in (CONTEXT.md → Acceso). The four real states, plus
 * `por-confirmar`, which is not a fifth state but an honest marker for data
 * we do not have yet: his calendar publishes access for two dates out of
 * fourteen (docs/content/fechas.md). Never fill a gap with an invented price.
 */
export type Acceso =
  | { tipo: "entrada-libre" }
  | { tipo: "boletos"; url: string; precioMXN?: number }
  | { tipo: "taquilla"; precioMXN?: number }
  | { tipo: "inscripcion"; url?: string; precioMXN?: number }
  | { tipo: "por-confirmar" };

export type TipoFecha = "recital" | "orquesta" | "camara" | "masterclass" | "curso";

export type Fecha = {
  id: string;
  /** YYYY-MM-DD, local date at the venue. */
  dia: string;
  /** HH:MM, 24-hour, local time at the venue. Omitted when unpublished. */
  hora?: string;
  /** UTC offset at the venue on that date. Mexico has had no DST since 2022. */
  utc?: string;
  tipo: TipoFecha;
  /** A proper noun (language-neutral) or a translated title. */
  titulo: string | Txt;
  detalle?: string | Txt;
  programa?: ProgramaSlug;
  recinto: {
    nombre?: string;
    ciudad?: string;
    /** ISO 3166 code, for structured data. Mexico when omitted. */
    pais?: string;
    enLinea?: boolean;
  };
  acceso: Acceso;
};
