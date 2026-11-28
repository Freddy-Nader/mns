import { cache } from "react";
import { apiVersion, dataset, projectId } from "./config";
import { toContent, type CmsData, type Content } from "./map";

// One round trip for the whole site. Orderable lists sort by orderRank.
const QUERY = `{
  "fechas": *[_type == "fecha"] | order(dia asc, hora asc) {
    _id, dia, hora, utc, tipo, titulo, tituloEn, detalle, detalleEn, recinto, acceso,
    "programa": programa->slug.current
  },
  "programas": *[_type == "programa"] | order(orderRank) {
    nombre, nombreEn, subtitulo, subtituloEn, descripcion, obras, formato,
    "slug": slug.current
  },
  "partituras": *[_type == "partitura"] | order(orderRank) {
    obra, autor, tipo, precioMXN, url, nota,
    "slug": slug.current,
    "video": video->{ youtube }
  },
  "videos": *[_type == "video"] | order(orderRank) {
    youtube, tituloYoutube, obra, autor, nota, estado, publicado, posterHD
  },
  "citas": *[_type == "cita"] | order(orderRank) {
    texto, textoCorto, idioma, medio, anio, pais, portada
  },
  "ajustes": *[_id == "ajustes"][0] {
    videosRecientes, videosEnCanal, partiturasEnTienda, precioMinimoTienda,
    "programaDestacado": programaDestacado->slug.current
  }
}`;

/**
 * All changing content, mapped to the site's own types. Tagged "cms" so the
 * Sanity webhook can expire it, and revalidated hourly as a safety net.
 * `cache` dedupes the call inside one render pass.
 */
export const getContent = cache(async (): Promise<Content> => {
  const url = `https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?query=${encodeURIComponent(QUERY)}&perspective=published`;
  const res = await fetch(url, { next: { tags: ["cms"], revalidate: 3600 } });
  if (!res.ok) throw new Error(`Sanity query failed: ${res.status}`);
  return toContent((await res.json()).result as CmsData);
});
