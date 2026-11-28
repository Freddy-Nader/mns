import { orderRankField } from "@sanity/orderable-document-list";
import { defineField, defineType } from "sanity";

const idRe = /(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/;
const bareRe = /^[\w-]{11}$/;
const youtubeId = (v?: string) => (v ? (v.match(idRe)?.[1] ?? (bareRe.test(v) ? v : undefined)) : undefined);

const estados: Record<string, string> = {
  auto: "Automático",
  fijado: "Fijado",
  oculto: "Oculto",
};

export const video = defineType({
  name: "video",
  title: "Video",
  type: "document",
  fields: [
    defineField({
      name: "youtube",
      title: "Enlace de YouTube",
      type: "string",
      validation: (r) =>
        r.required().custom((v) => (youtubeId(v) ? true : "Pega un enlace de YouTube válido, por ejemplo https://youtu.be/XXXXXXXXXXX")),
    }),
    defineField({
      name: "tituloYoutube",
      title: "Título en YouTube",
      type: "string",
      readOnly: true,
      description: "Se llena solo.",
    }),
    defineField({ name: "obra", title: "Obra", type: "string", description: "Si lo dejas vacío, se usa el título de YouTube." }),
    defineField({ name: "autor", title: "Autor", type: "string", description: "Si lo dejas vacío, se usa el título de YouTube." }),
    defineField({
      name: "nota",
      title: "Nota",
      type: "object",
      fields: [
        defineField({ name: "es", title: "Español", type: "string" }),
        defineField({ name: "en", title: "Inglés (opcional)", type: "string" }),
      ],
    }),
    defineField({
      name: "estado",
      title: "Estado en la portada",
      type: "string",
      initialValue: "auto",
      options: {
        list: [
          { title: "Automático (sale si es de los más recientes)", value: "auto" },
          { title: "Fijado (siempre sale, en el orden de la lista)", value: "fijado" },
          { title: "Oculto (no sale en la portada)", value: "oculto" },
        ],
        layout: "radio",
      },
      validation: (r) => r.required().error("Elige un estado."),
    }),
    defineField({ name: "publicado", title: "Publicado en YouTube", type: "datetime", readOnly: true }),
    defineField({ name: "posterHD", title: "Póster en alta resolución", type: "boolean", hidden: true }),
    orderRankField({ type: "video" }),
  ],
  preview: {
    select: { obra: "obra", tituloYoutube: "tituloYoutube", youtube: "youtube", estado: "estado" },
    prepare({ obra, tituloYoutube, youtube, estado }) {
      const id = youtubeId(youtube);
      return {
        title: obra || tituloYoutube || youtube,
        subtitle: estados[estado as string] ?? estado,
        media: id ? <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" style={{ objectFit: "cover" }} /> : undefined,
      };
    },
  },
});
