import { orderableDocumentListDeskItem } from "@sanity/orderable-document-list";
import type { StructureResolver } from "sanity/structure";

export const structure: StructureResolver = (S, context) =>
  S.list()
    .title("Contenido")
    .items([
      S.listItem()
        .title("Fechas")
        .schemaType("fecha")
        .child(S.documentTypeList("fecha").title("Fechas").defaultOrdering([{ field: "dia", direction: "desc" }])),
      orderableDocumentListDeskItem({ type: "partitura", title: "Partituras", S, context }),
      orderableDocumentListDeskItem({ type: "video", title: "Videos", S, context }),
      orderableDocumentListDeskItem({ type: "programa", title: "Programas", S, context }),
      orderableDocumentListDeskItem({ type: "cita", title: "Prensa", S, context }),
      S.divider(),
      S.listItem().title("Ajustes").id("ajustes").child(S.document().schemaType("ajustes").documentId("ajustes").title("Ajustes")),
    ]);
