import { Router, type IRouter } from "express";
import { db, auditsTable, auditAnswersTable, departmentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, ShadingType, BorderStyle, HeadingLevel,
} from "docx";
import ExcelJS from "exceljs";

const router: IRouter = Router();

const CATEGORY_LABELS: Record<string, string> = {
  "1s": "1S – Sınıflandır",
  "2s": "2S – Sırala & Düzenle",
  "3s": "3S – Sil & Temizle",
  "4s": "4S – Standartlaştır",
  "5s": "5S – Sürdür & Disiplin",
  "6s": "6S – Güvenlik",
};

async function fetchAuditData(id: number) {
  const [audit] = await db
    .select({
      id: auditsTable.id,
      auditorName: auditsTable.auditorName,
      auditDate: auditsTable.auditDate,
      totalScore: auditsTable.totalScore,
      maxTotalScore: auditsTable.maxTotalScore,
      scorePercentage: auditsTable.scorePercentage,
      notes: auditsTable.notes,
      departmentName: departmentsTable.name,
    })
    .from(auditsTable)
    .innerJoin(departmentsTable, eq(auditsTable.departmentId, departmentsTable.id))
    .where(eq(auditsTable.id, id));

  if (!audit) return null;

  const answers = await db
    .select()
    .from(auditAnswersTable)
    .where(eq(auditAnswersTable.auditId, id))
    .orderBy(auditAnswersTable.id);

  return { ...audit, answers };
}

// ───── Word Export ─────────────────────────────────────────────────────────
router.get("/:id/export/docx", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const audit = await fetchAuditData(id);
    if (!audit) { res.status(404).json({ error: "Not found" }); return; }

    const pct = Math.round(Number(audit.scorePercentage));
    const statusLabel = pct >= 90 ? "MÜKEMMEl" : pct >= 75 ? "İYİ" : pct >= 50 ? "ORTA" : "KRİTİK";

    const headerBg = "1C1C1C";
    const orangeColor = "F26522";

    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          // Title block
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: "PUTZMEISTER BETON POMPA A.Ş.", bold: true, size: 28, color: headerBg }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: "6S DENETİM RAPORU", bold: true, size: 22, color: orangeColor }),
            ],
          }),
          new Paragraph({ children: [new TextRun({ text: "" })] }),

          // Info table
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({ children: [
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Bölüm", bold: true })] })], width: { size: 25, type: WidthType.PERCENTAGE }, shading: { fill: "F5F5F5", type: ShadingType.CLEAR } }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: audit.departmentName })] })], width: { size: 25, type: WidthType.PERCENTAGE } }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Denetçi", bold: true })] })], width: { size: 25, type: WidthType.PERCENTAGE }, shading: { fill: "F5F5F5", type: ShadingType.CLEAR } }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: audit.auditorName })] })], width: { size: 25, type: WidthType.PERCENTAGE } }),
              ]}),
              new TableRow({ children: [
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Tarih", bold: true })] })], shading: { fill: "F5F5F5", type: ShadingType.CLEAR } }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: audit.auditDate })] })] }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Toplam Puan", bold: true })] })], shading: { fill: "F5F5F5", type: ShadingType.CLEAR } }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: `%${pct} — ${audit.totalScore}/${audit.maxTotalScore} (${statusLabel})`, bold: true, color: pct >= 75 ? "16A34A" : pct >= 50 ? "D97706" : "DC2626" })] })] }),
              ]}),
            ],
          }),
          new Paragraph({ children: [new TextRun({ text: "" })] }),

          // Answers
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: "SORU DETAYLARI", bold: true, size: 22, color: headerBg })] }),
          new Paragraph({ children: [new TextRun({ text: "" })] }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "#", bold: true, color: "FFFFFF" })] })], shading: { fill: headerBg, type: ShadingType.CLEAR }, width: { size: 5, type: WidthType.PERCENTAGE } }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Kategori", bold: true, color: "FFFFFF" })] })], shading: { fill: headerBg, type: ShadingType.CLEAR }, width: { size: 20, type: WidthType.PERCENTAGE } }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Soru", bold: true, color: "FFFFFF" })] })], shading: { fill: headerBg, type: ShadingType.CLEAR }, width: { size: 45, type: WidthType.PERCENTAGE } }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Uygunsuzluk", bold: true, color: "FFFFFF" })] })], shading: { fill: headerBg, type: ShadingType.CLEAR }, width: { size: 15, type: WidthType.PERCENTAGE } }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Puan", bold: true, color: "FFFFFF" })] })], shading: { fill: headerBg, type: ShadingType.CLEAR }, width: { size: 15, type: WidthType.PERCENTAGE } }),
                ],
              }),
              ...audit.answers.map((a, i) =>
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: String(i + 1) })] })], shading: { fill: i % 2 === 0 ? "FFFFFF" : "FAFAFA", type: ShadingType.CLEAR } }),
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: CATEGORY_LABELS[a.questionCategory] || a.questionCategory })] })], shading: { fill: i % 2 === 0 ? "FFFFFF" : "FAFAFA", type: ShadingType.CLEAR } }),
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: a.questionText })] }), ...(a.notes ? [new Paragraph({ children: [new TextRun({ text: `Not: ${a.notes}`, italics: true, color: "888888", size: 18 })] })] : [])], shading: { fill: i % 2 === 0 ? "FFFFFF" : "FAFAFA", type: ShadingType.CLEAR } }),
                    new TableCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(a.nonConformityCount), bold: a.nonConformityCount > 0, color: a.nonConformityCount > 0 ? "DC2626" : "16A34A" })] })], shading: { fill: i % 2 === 0 ? "FFFFFF" : "FAFAFA", type: ShadingType.CLEAR } }),
                    new TableCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `${a.score}/${a.maxScore}`, bold: true })] })], shading: { fill: i % 2 === 0 ? "FFFFFF" : "FAFAFA", type: ShadingType.CLEAR } }),
                  ],
                })
              ),
            ],
          }),

          ...(audit.notes ? [
            new Paragraph({ children: [new TextRun({ text: "" })] }),
            new Paragraph({ children: [new TextRun({ text: "Genel Notlar:", bold: true })] }),
            new Paragraph({ children: [new TextRun({ text: audit.notes, italics: true })] }),
          ] : []),

          new Paragraph({ children: [new TextRun({ text: "" })] }),
          new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `Rapor Tarihi: ${new Date().toLocaleDateString("tr-TR")}`, color: "888888", size: 18, italics: true })] }),
        ],
      }],
    });

    const buffer = await Packer.toBuffer(doc);
    const filename = `putzmeister-6s-denetim-${audit.auditDate}-${id}.docx`;
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Export failed" });
  }
});

// ───── Excel Export ────────────────────────────────────────────────────────
router.get("/:id/export/xlsx", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const audit = await fetchAuditData(id);
    if (!audit) { res.status(404).json({ error: "Not found" }); return; }

    const pct = Math.round(Number(audit.scorePercentage));
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Putzmeister 6S Denetim Sistemi";
    workbook.created = new Date();

    const ws = workbook.addWorksheet("6S Denetim Raporu", {
      pageSetup: { paperSize: 9, orientation: "landscape" },
    });

    ws.columns = [
      { width: 5 },   // #
      { width: 22 },  // Kategori
      { width: 50 },  // Soru
      { width: 16 },  // Uygunsuzluk
      { width: 12 },  // Puan
      { width: 20 },  // Not
    ];

    // Company header
    ws.mergeCells("A1:F1");
    ws.getCell("A1").value = "PUTZMEISTER BETON POMPA A.Ş. — 6S DENETİM RAPORU";
    ws.getCell("A1").font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } };
    ws.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1C1C1C" } };
    ws.getCell("A1").alignment = { horizontal: "center", vertical: "middle" };
    ws.getRow(1).height = 32;

    // Info rows
    const infoData = [
      ["Bölüm", audit.departmentName, "Denetçi", audit.auditorName],
      ["Tarih", audit.auditDate, "Toplam Puan", `%${pct} — ${audit.totalScore}/${audit.maxTotalScore}`],
    ];
    infoData.forEach((row, ri) => {
      const wsRow = ws.getRow(ri + 2);
      wsRow.values = ["", ...row.flatMap((v, i) => i % 2 === 0 ? [v] : [v, ""])];
      ws.mergeCells(`B${ri + 2}:C${ri + 2}`);
      ws.mergeCells(`D${ri + 2}:F${ri + 2}`);
      wsRow.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF5F5F5" } };
      wsRow.getCell(2).font = { bold: true };
      wsRow.getCell(4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF5F5F5" } };
      wsRow.getCell(4).font = { bold: true };
    });

    ws.addRow([]);

    // Table header
    const headerRow = ws.addRow(["#", "Kategori", "Soru", "Uygunsuzluk Sayısı", "Puan", "Not"]);
    headerRow.eachCell(cell => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF26522" } };
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      cell.border = { bottom: { style: "thin", color: { argb: "FFFFFFFF" } } };
    });
    ws.getRow(5).height = 22;

    // Data rows
    audit.answers.forEach((a, i) => {
      const row = ws.addRow([
        i + 1,
        CATEGORY_LABELS[a.questionCategory] || a.questionCategory,
        a.questionText,
        a.nonConformityCount,
        `${a.score}/${a.maxScore}`,
        a.notes || "",
      ]);

      const fill = { type: "pattern" as const, pattern: "solid" as const, fgColor: { argb: i % 2 === 0 ? "FFFFFFFF" : "FFFAFAFA" } };
      row.eachCell(cell => {
        cell.fill = fill;
        cell.alignment = { vertical: "middle", wrapText: true };
        cell.border = { bottom: { style: "hair" as const, color: { argb: "FFE5E7EB" } } };
      });
      if (a.nonConformityCount > 0) {
        row.getCell(4).font = { bold: true, color: { argb: "FFDC2626" } };
      } else {
        row.getCell(4).font = { color: { argb: "FF16A34A" } };
      }
      row.getCell(4).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(5).alignment = { horizontal: "center", vertical: "middle" };
      row.height = 20;
    });

    // Score summary row
    ws.addRow([]);
    const sumRow = ws.addRow(["", "", "TOPLAM PUAN", audit.totalScore, `%${pct}`, ""]);
    sumRow.eachCell(cell => {
      cell.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1C1C1C" } };
    });
    sumRow.height = 24;

    const filename = `putzmeister-6s-denetim-${audit.auditDate}-${id}.xlsx`;
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Export failed" });
  }
});

export default router;
