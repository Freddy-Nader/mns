import { defineField, defineType } from "sanity";

const tipos = [
  { title: "Recital", value: "recital" },
  { title: "Con orquesta", value: "orquesta" },
  { title: "Música de cámara", value: "camara" },
  { title: "Masterclass", value: "masterclass" },
  { title: "Curso", value: "curso" },
];

const accesos = [
  { title: "Entrada libre", value: "entrada-libre" },
  { title: "Boletos (enlace)", value: "boletos" },
  { title: "Taquilla", value: "taquilla" },
  { title: "Inscripción", value: "inscripcion" },
  { title: "Por confirmar", value: "por-confirmar" },
];

export const fecha = defineType({
  name: "fecha",
  title: "Fecha",
  type: "document",
  fieldsets: [{ name: "avanzado", title: "Avanzado", options: { collapsible: true, collapsed: true } }],
  orderings: [
    { title: "Día, más reciente primero", name: "diaDesc", by: [{ field: "dia", direction: "desc" }] },
    { title: "Día, más antiguo primero", name: "diaAsc", by: [{ field: "dia", direction: "asc" }] },
  ],
  fields: [
    defineField({ name: "dia", title: "Día", type: "date", validation: (r) => r.required().error("Falta el día.") }),
    defineField({
      name: "hora",
      title: "Hora",
      type: "string",
      description: "Hora local del recinto, en formato 24 horas.",
      validation: (r) => r.regex(/^([01]\d|2[0-3]):[0-5]\d$/, { name: "hora" }).error("Usa el formato 24 horas, por ejemplo 19:00"),
    }),
    defineField({
      name: "tipo",
      title: "Tipo",
      type: "string",
      options: { list: tipos, layout: "radio" },
      validation: (r) => r.required().error("Elige el tipo de fecha."),
    }),
    defineField({
      name: "titulo",
      title: "Título",
      type: "string",
      description: "El nombre como debe aparecer. Si es un nombre propio, no hace falta traducirlo.",
      validation: (r) => r.required().error("Falta el título."),
    }),
    defineField({ name: "tituloEn", title: "Título en inglés (opcional)", type: "string", description: "Solo si cambia en inglés." }),
    defineField({ name: "detalle", title: "Detalle", type: "string", description: "Una línea con más información, por ejemplo las obras o el programa." }),
    defineField({ name: "detalleEn", title: "Detalle en inglés (opcional)", type: "string", description: "Solo si cambia en inglés." }),
    defineField({ name: "programa", title: "Programa", type: "reference", to: [{ type: "programa" }] }),
    defineField({
      name: "recinto",
      title: "Recinto",
      type: "object",
      fields: [
        defineField({ name: "nombre", title: "Nombre", type: "string" }),
        defineField({ name: "ciudad", title: "Ciudad", type: "string" }),
        defineField({
          name: "pais",
          title: "País",
          type: "string",
          description: "Código de dos letras. MX para México.",
          initialValue: "MX",
          validation: (r) => r.regex(/^[A-Z]{2}$/, { name: "país" }).error("Usa dos letras mayúsculas, por ejemplo MX."),
        }),
        defineField({ name: "enLinea", title: "En línea", type: "boolean", initialValue: false }),
      ],
    }),
    defineField({
      name: "acceso",
      title: "Acceso",
      type: "object",
      description: "Cómo entra el público. Si no lo sabes todavía, deja «Por confirmar». No inventes precios.",
      fields: [
        defineField({
          name: "tipo",
          title: "Tipo de acceso",
          type: "string",
          options: { list: accesos, layout: "radio" },
          initialValue: "por-confirmar",
          validation: (r) => r.required().error("Elige el tipo de acceso."),
        }),
        defineField({
          name: "url",
          title: "Enlace",
          type: "url",
          hidden: ({ parent }) => parent?.tipo !== "boletos" && parent?.tipo !== "inscripcion",
        }),
        defineField({
          name: "precioMXN",
          title: "Precio (MXN)",
          type: "number",
          hidden: ({ parent }) => parent?.tipo === "entrada-libre" || parent?.tipo === "por-confirmar",
          validation: (r) => r.integer().min(1),
        }),
      ],
      validation: (r) =>
        r.custom((v) => {
          const a = v as { tipo?: string; url?: string } | undefined;
          return a?.tipo === "boletos" && !a.url ? "Para boletos hace falta el enlace de compra." : true;
        }),
    }),
    defineField({
      name: "utc",
      title: "Zona horaria (desfase UTC)",
      type: "string",
      fieldset: "avanzado",
      description: "Solo para fechas fuera de México. Ejemplo: -05:00 para Ecuador.",
      validation: (r) => r.regex(/^[+-]\d\d:\d\d$/, { name: "utc" }).error("Usa el formato -05:00 o +01:00."),
    }),
  ],
  preview: {
    select: { title: "titulo", dia: "dia", ciudad: "recinto.ciudad" },
    prepare: ({ title, dia, ciudad }) => ({ title, subtitle: [dia, ciudad].filter(Boolean).join(" · ") }),
  },
});
