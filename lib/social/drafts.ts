// Ready-to-edit social posts for a new date (issue #7). Pure, and only type
// imports, so the Node test runner loads it as is. Nothing here posts anything.
import type { RawFecha } from "@/lib/cms/map";

export const NETWORKS = ["facebook", "instagram", "linkedin", "x", "youtube"] as const;
export type Network = (typeof NETWORKS)[number];
export type Lang = "es" | "en";

export type Drafts = {
  lang: Lang;
  /** One plain-text post per network. */
  text: Record<Network, string>;
  /** YouTube needs a title as well as the description. */
  youtubeTitle: string;
};

const WORDS = {
  es: {
    lead: { concierto: "¡Un programa imperdible!", curso: "¡Inscripciones abiertas!" },
    online: "En línea",
    free: "Entrada libre",
    tickets: "Boletos",
    boxOffice: "Boletos en taquilla",
    signup: "Informes e inscripción",
    more: "Más fechas",
    bio: "enlace en la biografía",
    tags: ["#MauricioNaderPiano", "#PianistaMexicano", "#piano"],
  },
  en: {
    lead: { concierto: "A programme not to be missed!", curso: "Registration is open!" },
    online: "Online",
    free: "Free admission",
    tickets: "Tickets",
    boxOffice: "Tickets at the box office",
    signup: "Information and registration",
    more: "More dates",
    bio: "link in bio",
    tags: ["#MauricioNaderPiano", "#MexicanPianist", "#piano"],
  },
} as const;

/** Spanish for Mexico, English when the venue is abroad. */
export function langFor(f: RawFecha): Lang {
  const pais = f.recinto?.pais;
  return pais && pais !== "MX" ? "en" : "es";
}

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

/** "Jueves 15 de octubre" or "Thursday, October 15". */
export function longDate(dia: string, lang: Lang): string {
  const d = new Date(`${dia}T12:00:00Z`);
  const opts = { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" } as const;
  const out = capitalize(new Intl.DateTimeFormat(lang === "es" ? "es-MX" : "en-US", opts).format(d));
  return lang === "es" ? out.replace(",", "") : out;
}

/** "19:30" → "7:30 pm", the way his own posts write it. */
export function clock(hora: string): string {
  const [h, m] = hora.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

function cityTag(ciudad?: string | null): string | undefined {
  if (!ciudad) return undefined;
  if (/ciudad de m[eé]xico|cdmx|mexico city/i.test(ciudad)) return "#CDMX";
  const word = ciudad.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]/g, "");
  return word ? `#${word}` : undefined;
}

function access(f: RawFecha, lang: Lang, links: boolean): string | undefined {
  const w = WORDS[lang];
  const a = f.acceso;
  const price = a?.precioMXN ? ` ($${a.precioMXN} MXN)` : "";
  const url = (u?: string | null) => (u ? `: ${links ? u : w.bio}` : "");
  switch (a?.tipo) {
    case "entrada-libre":
      return w.free;
    case "boletos":
      return `${w.tickets}${price}${url(a.url)}`;
    case "taquilla":
      return `${w.boxOffice}${price}`;
    case "inscripcion":
      return `${w.signup}${price}${url(a.url)}`;
    default:
      return undefined;
  }
}

// X counts every link as 23 characters, whatever its length.
const xLength = (s: string) => s.replace(/https?:\/\/\S+/g, "x".repeat(23)).length;

export function buildDrafts(f: RawFecha, siteUrl: string): Drafts {
  if (!f.dia) throw new Error(`Fecha ${f._id}: missing dia`);
  const lang = langFor(f);
  const w = WORDS[lang];
  const titulo = (lang === "en" && f.tituloEn) || f.titulo || "";
  const detalle = (lang === "en" && f.detalleEn) || f.detalle || "";
  const curso = f.tipo === "masterclass" || f.tipo === "curso";
  const r = f.recinto ?? {};
  const venue = r.enLinea ? w.online : [r.nombre, r.ciudad].filter(Boolean).join(", ");
  const page = `${siteUrl}${lang === "en" ? "/en" : ""}/fechas`;
  const city = cityTag(r.ciudad);
  const tags = city ? [...w.tags, city] : [...w.tags];

  const details = (links: boolean) =>
    [
      `🗓 ${longDate(f.dia!, lang)}`,
      f.hora ? `⏰ ${clock(f.hora)}` : undefined,
      venue ? `🗺 ${venue}` : undefined,
      access(f, lang, links) ? `🎫 ${access(f, lang, links)}` : undefined,
    ].filter(Boolean);

  const long = (links: boolean, hashtags: string[]) =>
    [
      titulo,
      curso ? w.lead.curso : w.lead.concierto,
      "",
      ...details(links),
      ...(detalle ? ["", detalle] : []),
      "",
      links ? `${w.more}: ${page}` : `${w.more}: ${w.bio}`,
      "",
      hashtags.join(" "),
    ].join("\n");

  // Short version for X, cut down until it fits in 280.
  const shortParts = [titulo, `🗓 ${longDate(f.dia, lang)}${f.hora ? ` ⏰ ${clock(f.hora)}` : ""}`, venue ? `🗺 ${venue}` : "", page, w.tags.slice(0, 2).join(" ")];
  let x = shortParts.filter(Boolean).join("\n");
  if (xLength(x) > 280) x = shortParts.filter((p, i) => p && i !== 2).join("\n");
  if (xLength(x) > 280) x = `${titulo.slice(0, titulo.length - (xLength(x) - 279))}…${x.slice(titulo.length)}`;

  return {
    lang,
    text: {
      facebook: long(true, tags),
      linkedin: long(true, tags.slice(0, 3)),
      instagram: long(false, tags),
      x,
      youtube: long(true, tags),
    },
    youtubeTitle: `${titulo}. Mauricio Nader, piano`.slice(0, 100),
  };
}
