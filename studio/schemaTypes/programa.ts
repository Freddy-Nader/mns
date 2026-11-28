import { orderRankField } from "@sanity/orderable-document-list";
import { defineField, defineType } from "sanity";

export const programa = defineType({
  name: "programa",
  title: "Programa",
  type: "document",
  fields: [
    defineField({ name: "nombre", title: "Nombre", type: "string", validation: (r) => r.required().error("Falta el nombre.") }),
    defineField({ name: "nombreEn", title: "Nombre en inglés (opcional)", type: "string", description: "Solo si cambia en inglés." }),
    defineField({
      name: "slug",
      title: "Dirección (slug)",
      type: "slug",
      options: { source: "nombre" },
      description: "Se genera solo. No lo cambies después de publicar, porque es parte de la dirección de la página.",
      validation: (r) => r.required().error("Falta la dirección. Pulsa «Generar»."),
    }),
    defineField({ name: "subtitulo", title: "Subtítulo", type: "string" }),
    defineField({ name: "subtituloEn", title: "Subtítulo en inglés (opcional)", type: "string" }),
    defineField({
      name: "descripcion",
      title: "Descripción",
      type: "object",
      fields: [
        defineField({ name: "es", title: "Español", type: "text", rows: 4, validation: (r) => r.required().error("Falta la descripción en español.") }),
        defineField({
          name: "en",
          title: "Inglés (opcional)",
          type: "text",
          rows: 4,
          validation: (r) => r.custom((v) => (v ? true : { message: "Falta la versión en inglés. Mientras tanto se muestra el español.", level: "warning" })),
        }),
      ],
    }),
    defineField({
      name: "obras",
      title: "Compositores",
      type: "array",
      of: [{ type: "string" }],
      description: "Solo el apellido, en el orden del programa.",
    }),
    defineField({
      name: "formato",
      title: "Formato",
      type: "string",
      options: {
        list: [
          { title: "Recital", value: "recital" },
          { title: "Con orquesta", value: "orquesta" },
          { title: "Charla", value: "charla" },
        ],
        layout: "radio",
      },
      validation: (r) => r.required().error("Elige el formato."),
    }),
    orderRankField({ type: "programa" }),
  ],
  preview: { select: { title: "nombre", subtitle: "subtitulo" } },
});
