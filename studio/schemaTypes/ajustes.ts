import { defineField, defineType } from "sanity";

export const ajustes = defineType({
  name: "ajustes",
  title: "Ajustes",
  type: "document",
  fields: [
    defineField({
      name: "programaDestacado",
      title: "Programa destacado",
      type: "reference",
      to: [{ type: "programa" }],
      validation: (r) => r.required().error("Elige el programa destacado."),
    }),
    defineField({
      name: "videosRecientes",
      title: "Videos recientes en la portada",
      type: "number",
      description: "Cuántos de los últimos videos del canal se agregan después de los fijados.",
      initialValue: 0,
      validation: (r) => r.integer().min(0).max(6),
    }),
    defineField({ name: "videosEnCanal", title: "Videos en el canal", type: "number", validation: (r) => r.integer() }),
    defineField({ name: "partiturasEnTienda", title: "Partituras en la tienda", type: "number", validation: (r) => r.integer() }),
    defineField({ name: "precioMinimoTienda", title: "Precio más bajo en la tienda (MXN)", type: "number", validation: (r) => r.integer() }),
  ],
  preview: { prepare: () => ({ title: "Ajustes" }) },
});
