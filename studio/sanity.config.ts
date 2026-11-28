import { esESLocale } from "@sanity/locale-es-es";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { dataset, projectId } from "./env";
import { schemaTypes } from "./schemaTypes";
import { structure } from "./structure";

export default defineConfig({
  name: "default",
  title: "Mauricio Nader",
  projectId,
  dataset,
  plugins: [structureTool({ structure }), esESLocale()],
  schema: {
    types: schemaTypes,
    templates: (templates) => templates.filter(({ schemaType }) => schemaType !== "ajustes"),
  },
  document: {
    newDocumentOptions: (prev) => prev.filter((item) => item.templateId !== "ajustes"),
    actions: (prev, { schemaType }) =>
      schemaType === "ajustes" ? prev.filter(({ action }) => action !== "delete" && action !== "duplicate") : prev,
  },
});
