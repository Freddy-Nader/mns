// Types only. The data lives in Sanity (docs/adr/0007-sanity-cms.md) and is mapped in lib/cms/map.ts.
import type { Txt } from "@/lib/i18n";

export type Video = {
  id: string;
  obra: string;
  autor: string;
  nota: Txt;
  /** Slug of the score for sale that links to this video. Derived in lib/cms/map.ts. */
  partitura?: string;
  /** YouTube serves a 1280px poster only for some uploads. */
  posterHD?: boolean;
};
