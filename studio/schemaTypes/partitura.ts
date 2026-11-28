import { orderRankField } from "@sanity/orderable-document-list";
import { defineField, defineType } from "sanity";

const checkout = /^https:\/\/nadermusic\.lemonsqueezy\.com\/checkout\/buy\/[0-9a-f-]{36}$/;

export const partitura = defineType({
  name: "partitura",
  title: "Partitura",
  type: "document",
  fields: [
    defineField({ name: "obra", title: "Obra", type: "string", validation: (r) => r.required().error("Falta la obra.") }),
    defineField({ name: "autor", title: "Autor", type: "string", validation: (r) => r.required().error("Falta el autor.") }),
    defineField({
      name: "slug",
      title: "Dirección (slug)",
      type: "slug",
      options: { source: "obra" },
      validation: (r) => r.required().error("Falta la dirección. Pulsa «Generar»."),
    }),
    defineField({
      name: "tipo",
      title: "Tipo",
      type: "string",
      options: {
        list: [
          { title: "Arreglo", value: "arreglo" },
          { title: "Transcripción", value: "transcripcion" },
          { title: "Obra original", value: "original" },
        ],
        layout: "radio",
      },
      validation: (r) => r.required().error("Elige el tipo."),
    }),
    defineField({
      name: "precioMXN",
      title: "Precio (MXN)",
      type: "number",
      validation: (r) => r.required().integer().min(1).error("Escribe el precio en pesos, sin decimales."),
    }),
    defineField({
      name: "url",
      title: "Enlace de compra",
      type: "url",
      validation: (r) =>
        r.required().custom((v) =>
          !v || checkout.test(v) ? true : "Pega el enlace de compra de Lemon Squeezy (empieza con https://nadermusic.lemonsqueezy.com/checkout/buy/).",
        ),
    }),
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
      name: "video",
      title: "Grabación",
      type: "reference",
      to: [{ type: "video" }],
      description: "La grabación sirve como muestra gratis de la partitura.",
    }),
    orderRankField({ type: "partitura" }),
  ],
  preview: { select: { title: "obra", subtitle: "autor" } },
});
