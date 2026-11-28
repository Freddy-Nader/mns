import { orderRankField } from "@sanity/orderable-document-list";
import { defineField, defineType } from "sanity";

export const cita = defineType({
  name: "cita",
  title: "Cita de prensa",
  type: "document",
  fields: [
    defineField({
      name: "texto",
      title: "Texto",
      type: "text",
      rows: 4,
      description: "Tal cual la publicó el medio, en su idioma original. No se traduce.",
      validation: (r) => r.required().error("Falta el texto de la cita."),
    }),
    defineField({ name: "textoCorto", title: "Versión corta para la portada", type: "text", rows: 2 }),
    defineField({
      name: "idioma",
      title: "Idioma de la cita",
      type: "string",
      options: {
        list: [
          { title: "Español", value: "es" },
          { title: "Inglés", value: "en" },
        ],
        layout: "radio",
      },
      validation: (r) => r.required().error("Elige el idioma."),
    }),
    defineField({ name: "medio", title: "Medio", type: "string", validation: (r) => r.required().error("Falta el medio.") }),
    defineField({ name: "anio", title: "Año", type: "number", validation: (r) => r.integer() }),
    defineField({
      name: "pais",
      title: "País",
      type: "object",
      fields: [
        defineField({ name: "es", title: "Español", type: "string", validation: (r) => r.required().error("Falta el país en español.") }),
        defineField({ name: "en", title: "Inglés (opcional)", type: "string" }),
      ],
    }),
    defineField({
      name: "portada",
      title: "Mostrar en la portada",
      type: "boolean",
      description: "Se muestran las primeras tres marcadas, en el orden de la lista.",
      initialValue: false,
    }),
    orderRankField({ type: "cita" }),
  ],
  preview: { select: { title: "medio", subtitle: "texto" } },
});
