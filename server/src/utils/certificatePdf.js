import PDFDocument from "pdfkit";

export function buildCertificatePdf({ appName, signatory, participantName, groupName, level, total }) {
  const doc = new PDFDocument({ size: "A4", margin: 60 });

  doc.fontSize(22).text(appName, { align: "center" });
  doc.moveDown(1);

  doc.fontSize(28).text("CERTIFICATE OF ACHIEVEMENT", { align: "center" });
  doc.moveDown(1.5);

  doc.fontSize(14).text("This certifies that", { align: "center" });
  doc.moveDown(0.5);

  doc.fontSize(24).text(participantName, { align: "center", underline: true });
  doc.moveDown(1);

  doc.fontSize(14).text(`Group: ${groupName}  ${level ? `(${level})` : ""}`, { align: "center" });
  doc.moveDown(0.5);
  doc.fontSize(14).text(`Total Points: ${Number(total).toFixed(2)}`, { align: "center" });

  doc.moveDown(3);
  doc.fontSize(12).text(`Signed: ${signatory}`, { align: "right" });
  doc.moveDown(0.2);
  doc.text(`Date: ${new Date().toLocaleDateString()}`, { align: "right" });

  return doc;
}
