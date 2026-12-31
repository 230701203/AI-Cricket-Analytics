import type { Report } from "@/services/report";

/** Builds the PDF in the browser; the libraries load only when a download is asked for. */
export async function downloadPdf(report: Report) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const doc = new jsPDF();
  doc.setFontSize(14);
  doc.text(report.title, 14, 16);
  doc.setFontSize(9);
  doc.text(
    `Generated ${new Date().toLocaleDateString()}. Match data: Cricsheet (ODC-BY) and your own scoring.`,
    14,
    22,
  );
  autoTable(doc, { head: [report.head], body: report.rows, startY: 27, styles: { fontSize: 9 } });
  doc.save(`${report.title.replace(/[^A-Za-z0-9]+/g, "_")}.pdf`);
}
