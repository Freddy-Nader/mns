// Types only. The data lives in Sanity (docs/adr/0007-sanity-cms.md) and is mapped in lib/cms/map.ts.
import type { Txt } from "@/lib/i18n";

export type TipoPartitura = "arreglo" | "transcripcion" | "original";

export type Partitura = {
  slug: string;
  /** Work title, language-neutral. Every current listing is for solo piano. */
  obra: string;
  nota?: Txt;
  autor: string;
  tipo: TipoPartitura;
  precioMXN: number;
  /** Lemon Squeezy product checkout. */
  url: string;
  /** YouTube id of his recording of it. */
  video?: string;
};
