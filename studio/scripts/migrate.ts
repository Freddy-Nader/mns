// Ran once on 2026-11-27 and no longer runs, because the data left content/ in plan 003.
// One-time migration of content/*.ts into the Sanity dataset (plan 002).
// Fixed _ids make every run a createOrReplace, so reruns do not duplicate.
// WARNING: a rerun overwrites edits made in the Studio. Never rerun it once
// Mauricio starts editing. Once plan 003 removes the data arrays from
// content/*.ts this script no longer runs; keep it as a record of the mapping.
//
// Usage:
//   node --experimental-strip-types studio/scripts/migrate.ts --dry
//   SANITY_WRITE_TOKEN=... node --experimental-strip-types studio/scripts/migrate.ts
import { fechas } from "../../content/fechas.ts";
import { programas, programaDestacado } from "../../content/programas.ts";
import { partituras, partiturasEnTienda, precioMinimoTienda } from "../../content/partituras.ts";
import { videos, canalVideos } from "../../content/videos.ts";
import { citas, citasBio } from "../../content/prensa.ts";
import { projectId, dataset } from "../env.ts";

declare const process: { argv: string[]; env: Record<string, string | undefined>; exit(code: number): never };

type Doc = { _id: string; _type: string; [k: string]: unknown };
type Txt = { es: string; en: string };

// Spanish field gets the string (or Txt.es), the English field gets Txt.en only.
const es = (v: string | Txt | undefined) => (v === undefined ? undefined : typeof v === "string" ? v : v.es);
const en = (v: string | Txt | undefined) => (v !== undefined && typeof v !== "string" ? v.en : undefined);
const ref = (id: string) => ({ _type: "reference", _ref: id });
const slug = (s: string) => ({ _type: "slug", current: s });
const clean = <T extends Record<string, unknown>>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

// LexoRank, as the orderable plugin writes it ("0|" + 6 base-36 digits + ":").
// Ascending, evenly spaced, starting near the middle of the range.
const rank = (i: number) => "0|" + (parseInt("hzzzzz", 36) + i * 1000).toString(36).padStart(6, "0") + ":";

if (citasBio[1] !== citas[1] || citasBio[9] !== citas[2]) {
  console.error("citasBio[1] and citasBio[9] must be the same objects as citas[1] and citas[2].");
  process.exit(1);
}

const docsProgramas: Doc[] = programas.map((p, i) =>
  clean({
    _id: `programa-${p.slug}`,
    _type: "programa",
    nombre: es(p.nombre),
    nombreEn: en(p.nombre),
    slug: slug(p.slug),
    subtitulo: es(p.subtitulo),
    subtituloEn: en(p.subtitulo),
    descripcion: { es: p.descripcion.es, en: p.descripcion.en },
    obras: p.obras,
    formato: p.formato,
    orderRank: rank(i),
  }),
);

const mkVideo = (id: string, v: { obra: string; autor: string; nota: Txt; posterHD?: boolean }, estado: string, i: number): Doc =>
  clean({
    _id: `video-${id}`,
    _type: "video",
    youtube: `https://www.youtube.com/watch?v=${id}`,
    obra: v.obra,
    autor: v.autor,
    nota: { es: v.nota.es, en: v.nota.en },
    estado,
    posterHD: v.posterHD,
    orderRank: rank(i),
  });
const docsVideos: Doc[] = [
  ...videos.map((v, i) => mkVideo(v.id, v, "fijado", i)),
  mkVideo("dDE5nHYEMPw", { obra: "Air", autor: "J. S. Bach", nota: { es: "", en: "" } }, "oculto", videos.length),
  mkVideo("gKyqc7PDQoQ", { obra: "Tres parodias", autor: "Mauricio Nader", nota: { es: "", en: "" } }, "oculto", videos.length + 1),
];

const docsPartituras: Doc[] = partituras.map((p, i) =>
  clean({
    _id: `partitura-${p.slug}`,
    _type: "partitura",
    obra: p.obra,
    autor: p.autor,
    slug: slug(p.slug),
    tipo: p.tipo,
    precioMXN: p.precioMXN,
    url: p.url,
    nota: p.nota ? { es: p.nota.es, en: p.nota.en } : undefined,
    video: p.video ? ref(`video-${p.video}`) : undefined,
    orderRank: rank(i),
  }),
);

const docsFechas: Doc[] = fechas.map((f) =>
  clean({
    _id: `fecha-${f.id}`,
    _type: "fecha",
    dia: f.dia,
    hora: f.hora,
    tipo: f.tipo,
    titulo: es(f.titulo),
    tituloEn: en(f.titulo),
    detalle: es(f.detalle),
    detalleEn: en(f.detalle),
    programa: f.programa ? ref(`programa-${f.programa}`) : undefined,
    recinto: clean({ ...f.recinto, pais: f.recinto.pais ?? "MX" }),
    acceso: { ...f.acceso },
    utc: f.utc,
  }),
);

const docsCitas: Doc[] = citasBio.map((c, i) =>
  clean({
    _id: `cita-${i}`,
    _type: "cita",
    texto: c.texto,
    textoCorto: i === 0 ? citas[0].texto : undefined,
    idioma: c.idioma,
    medio: c.medio,
    anio: c.anio,
    pais: { es: c.pais.es, en: c.pais.en },
    portada: i === 0 || i === 1 || i === 9,
    orderRank: rank(i),
  }),
);

const docAjustes: Doc = {
  _id: "ajustes",
  _type: "ajustes",
  programaDestacado: ref(`programa-${programaDestacado}`),
  videosRecientes: 0,
  videosEnCanal: canalVideos,
  partiturasEnTienda,
  precioMinimoTienda,
};

// Referenced documents first.
const batches: [string, Doc[]][] = [
  ["programas", docsProgramas],
  ["videos", docsVideos],
  ["partituras", docsPartituras],
  ["fechas", docsFechas],
  ["citas", docsCitas],
  ["ajustes", [docAjustes]],
];

if (process.argv.includes("--dry")) {
  for (const [, docs] of batches) for (const d of docs) console.log(JSON.stringify(d, null, 2));
  process.exit(0);
}

const token = process.env.SANITY_WRITE_TOKEN;
if (!token) {
  console.error("Missing SANITY_WRITE_TOKEN. Pass it in the environment, never in a file.");
  process.exit(1);
}

for (const [name, docs] of batches) {
  const res = await fetch(`https://${projectId}.api.sanity.io/v2025-02-19/data/mutate/${dataset}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ mutations: docs.map((d) => ({ createOrReplace: d })) }),
  });
  if (!res.ok) {
    console.error(`${name}: HTTP ${res.status} ${(await res.text()).slice(0, 500)}`);
    process.exit(1);
  }
  console.log(`ok ${name} (${docs.length})`);
}
