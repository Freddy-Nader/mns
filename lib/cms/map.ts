// Pure mapping from Sanity's shapes to the site's types in content/*.ts.
// Only type imports here, so the Node test runner can load this file as is.
import type { Acceso, Fecha, TipoFecha } from "@/content/fechas";
import type { Programa } from "@/content/programas";
import type { Partitura, TipoPartitura } from "@/content/partituras";
import type { Cita } from "@/content/prensa";
import type { Video } from "@/content/videos";
import type { Txt } from "@/lib/i18n";

type Maybe<T> = T | null | undefined;
type RawTxt = Maybe<{ es?: Maybe<string>; en?: Maybe<string> }>;

export type RawFecha = {
  _id: string;
  dia?: Maybe<string>;
  hora?: Maybe<string>;
  utc?: Maybe<string>;
  tipo?: Maybe<string>;
  titulo?: Maybe<string>;
  tituloEn?: Maybe<string>;
  detalle?: Maybe<string>;
  detalleEn?: Maybe<string>;
  programa?: Maybe<string>;
  recinto?: Maybe<{ nombre?: Maybe<string>; ciudad?: Maybe<string>; pais?: Maybe<string>; enLinea?: Maybe<boolean> }>;
  acceso?: Maybe<{ tipo?: Maybe<string>; url?: Maybe<string>; precioMXN?: Maybe<number> }>;
};
export type RawPrograma = {
  slug: string;
  nombre: string;
  nombreEn?: Maybe<string>;
  subtitulo?: Maybe<string>;
  subtituloEn?: Maybe<string>;
  descripcion: { es: string; en?: Maybe<string> };
  obras?: Maybe<string[]>;
  formato: Programa["formato"];
};
export type RawPartitura = {
  slug: string;
  obra: string;
  autor: string;
  tipo: TipoPartitura;
  precioMXN: number;
  url: string;
  nota?: RawTxt;
  video?: Maybe<{ youtube?: Maybe<string> }>;
};
export type RawVideo = {
  youtube: string;
  tituloYoutube?: Maybe<string>;
  obra?: Maybe<string>;
  autor?: Maybe<string>;
  nota?: RawTxt;
  estado?: Maybe<string>;
  publicado?: Maybe<string>;
  posterHD?: Maybe<boolean>;
};
export type RawCita = {
  texto: string;
  textoCorto?: Maybe<string>;
  idioma: Cita["idioma"];
  medio: string;
  anio?: Maybe<number>;
  pais: { es: string; en?: Maybe<string> };
  portada?: Maybe<boolean>;
};
export type CmsData = {
  fechas: RawFecha[];
  programas: RawPrograma[];
  partituras: RawPartitura[];
  videos: RawVideo[];
  citas: RawCita[];
  ajustes?: Maybe<{
    programaDestacado: string;
    videosRecientes?: Maybe<number>;
    videosEnCanal: number;
    partiturasEnTienda: number;
    precioMinimoTienda: number;
  }>;
};

export type Content = {
  fechas: Fecha[];
  programas: Programa[];
  partituras: Partitura[];
  videos: Video[];
  citas: Cita[];
  citasBio: Cita[];
  programaDestacado: string;
  videosEnCanal: number;
  partiturasEnTienda: number;
  precioMinimoTienda: number;
};

/** A proper noun stays a plain string. It becomes a Txt only when English differs. */
export function txtOrString(es: string, en?: Maybe<string>): string | Txt {
  return en ? { es, en } : es;
}

/** English falls back to Spanish, so a missing translation never renders empty. */
export function txt(es: string, en?: Maybe<string>): Txt {
  return { es, en: en || es };
}

const YT = /(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/;
const BARE = /^[\w-]{11}$/;

export function youtubeId(s: string): string | undefined {
  return s.match(YT)?.[1] ?? (BARE.test(s) ? s : undefined);
}

/** Poster ground in the programme wall, by list position. Design, so it lives in code. */
export const TONOS = ["ink", "paper", "ink", "grey", "paper", "paper", "grey", "ink", "grey"] as const;

/** Pinned videos in list order, then the newest `recientes` automatic ones. Hidden never. */
export function showcase<V extends { estado?: Maybe<string>; publicado?: Maybe<string> }>(videos: V[], recientes: number): V[] {
  const fijados = videos.filter((v) => v.estado === "fijado");
  const autos = videos
    .filter((v) => v.estado === "auto")
    .sort((a, b) => (b.publicado ?? "").localeCompare(a.publicado ?? ""))
    .slice(0, recientes);
  return [...fijados, ...autos];
}

const TIPOS_FECHA: readonly string[] = ["recital", "orquesta", "camara", "masterclass", "curso"];

function mapAcceso(id: string, a: RawFecha["acceso"]): Acceso {
  const num = a?.precioMXN ?? undefined;
  const url = a?.url ?? undefined;
  switch (a?.tipo) {
    case "entrada-libre":
      return { tipo: "entrada-libre" };
    case "por-confirmar":
      return { tipo: "por-confirmar" };
    case "boletos":
      if (!url) throw new Error(`Fecha ${id}: boletos needs a url`);
      return num === undefined ? { tipo: "boletos", url } : { tipo: "boletos", url, precioMXN: num };
    case "taquilla":
      return num === undefined ? { tipo: "taquilla" } : { tipo: "taquilla", precioMXN: num };
    case "inscripcion": {
      const r: Extract<Acceso, { tipo: "inscripcion" }> = { tipo: "inscripcion" };
      if (url) r.url = url;
      if (num !== undefined) r.precioMXN = num;
      return r;
    }
    default:
      throw new Error(`Fecha ${id}: unknown acceso tipo "${a?.tipo}"`);
  }
}

function mapFecha(f: RawFecha): Fecha {
  if (!f.dia) throw new Error(`Fecha ${f._id}: missing dia`);
  if (!f.tipo || !TIPOS_FECHA.includes(f.tipo)) throw new Error(`Fecha ${f._id}: unknown tipo "${f.tipo}"`);
  const r = f.recinto ?? {};
  const recinto: Fecha["recinto"] = {};
  if (r.nombre) recinto.nombre = r.nombre;
  if (r.ciudad) recinto.ciudad = r.ciudad;
  if (r.pais && r.pais !== "MX") recinto.pais = r.pais;
  if (r.enLinea) recinto.enLinea = true;
  const out: Fecha = {
    id: f._id,
    dia: f.dia,
    tipo: f.tipo as TipoFecha,
    titulo: txtOrString(f.titulo ?? "", f.tituloEn),
    recinto,
    acceso: mapAcceso(f._id, f.acceso),
  };
  if (f.hora) out.hora = f.hora;
  if (f.utc) out.utc = f.utc;
  if (f.detalle) out.detalle = txtOrString(f.detalle, f.detalleEn);
  if (f.programa) out.programa = f.programa;
  return out;
}

function mapPrograma(p: RawPrograma, i: number): Programa {
  const out: Programa = {
    slug: p.slug,
    nombre: txtOrString(p.nombre, p.nombreEn),
    descripcion: txt(p.descripcion.es, p.descripcion.en),
    obras: p.obras ?? [],
    formato: p.formato,
    tono: TONOS[i % TONOS.length],
  };
  if (p.subtitulo) out.subtitulo = txtOrString(p.subtitulo, p.subtituloEn);
  return out;
}

function mapPartitura(p: RawPartitura): Partitura {
  const out: Partitura = { slug: p.slug, obra: p.obra, autor: p.autor, tipo: p.tipo, precioMXN: p.precioMXN, url: p.url };
  if (p.nota?.es) out.nota = txt(p.nota.es, p.nota.en);
  const video = p.video?.youtube ? youtubeId(p.video.youtube) : undefined;
  if (video) out.video = video;
  return out;
}

function mapVideo(v: RawVideo, partituras: Partitura[]): Video {
  const id = youtubeId(v.youtube);
  if (!id) throw new Error(`Video "${v.youtube}": not a YouTube link`);
  const out: Video = {
    id,
    obra: v.obra || v.tituloYoutube || "",
    autor: v.autor ?? "",
    nota: txt(v.nota?.es ?? "", v.nota?.en),
  };
  // Derived, so the score to video link lives in one place (the partitura's reference).
  const score = partituras.find((p) => p.video === id);
  if (score) out.partitura = score.slug;
  if (v.posterHD) out.posterHD = true;
  return out;
}

function mapCita(c: RawCita, short: boolean): Cita {
  const out: Cita = {
    texto: short && c.textoCorto ? c.textoCorto : c.texto,
    idioma: c.idioma,
    medio: c.medio,
    pais: { es: c.pais.es, en: c.pais.en || c.pais.es },
  };
  if (c.anio) out.anio = c.anio;
  return out;
}

export function toContent(raw: CmsData): Content {
  // Next keeps serving the last good page when a re-render throws:
  // "If an error is thrown while attempting to revalidate data, the last
  // successfully generated data will continue to be served from the cache."
  // (node_modules/next/dist/docs/01-app/02-guides/incremental-static-regeneration.md)
  if (!raw.ajustes) throw new Error("Sanity: the ajustes document is missing");
  const a = raw.ajustes;
  const partituras = raw.partituras.map(mapPartitura);
  const videos = showcase(raw.videos, a.videosRecientes ?? 0).map((v) => mapVideo(v, partituras));
  return {
    fechas: raw.fechas.map(mapFecha),
    programas: raw.programas.map(mapPrograma),
    partituras,
    videos,
    citas: raw.citas.filter((c) => c.portada).slice(0, 3).map((c) => mapCita(c, true)),
    citasBio: raw.citas.map((c) => mapCita(c, false)),
    programaDestacado: a.programaDestacado,
    videosEnCanal: a.videosEnCanal,
    partiturasEnTienda: a.partiturasEnTienda,
    precioMinimoTienda: a.precioMinimoTienda,
  };
}
