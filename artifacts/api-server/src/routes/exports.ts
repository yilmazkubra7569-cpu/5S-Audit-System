import { Router, type IRouter } from "express";
import { db, auditsTable, auditAnswersTable, departmentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import path from "path";
import fs from "fs";
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, ShadingType, BorderStyle, HeadingLevel, ImageRun,
} from "docx";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";

const router: IRouter = Router();

const CATEGORY_LABELS: Record<string, string> = {
  "1s": "1S – Sınıflandır",
  "2s": "2S – Sırala & Düzenle",
  "3s": "3S – Sil & Temizle",
  "4s": "4S – Standartlaştır",
  "5s": "5S – Sürdür & Disiplin",
  "6s": "6S – Güvenlik",
};

const uploadsDir = path.resolve(__dirname, "../public/uploads");

function resolvePhotoPath(url: string): string | null {
  const filename = url.split("/").pop();
  if (!filename) return null;
  const fullPath = path.join(uploadsDir, filename);
  return fs.existsSync(fullPath) ? fullPath : null;
}

function parsePhotos(raw: unknown): string[] {
  try {
    if (Array.isArray(raw)) return raw as string[];
    if (typeof raw === "string") return JSON.parse(raw);
  } catch {}
  return [];
}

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

    // Group answers by category
    const grouped = new Map<string, typeof audit.answers>();
    audit.answers.forEach(a => {
      const cat = a.questionCategory || "unknown";
      if (!grouped.has(cat)) grouped.set(cat, []);
      grouped.get(cat)!.push(a);
    });

    const categoryRows: any[] = [];

    for (const [cat, catAnswers] of grouped) {
      const totalNC = catAnswers.reduce((s, a) => s + (a.nonConformityCount || 0), 0);
      const catScore = Math.max(0, 10 - totalNC);
      const catLabel = CATEGORY_LABELS[cat] || cat;

      categoryRows.push(
        new Paragraph({ children: [new TextRun({ text: "" })] }),
        new Paragraph({
          children: [
            new TextRun({ text: `${catLabel}  |  Toplam Kusur: ${totalNC}  |  Puan: ${catScore}/10`, bold: true, size: 20, color: totalNC > 0 ? "DC2626" : "16A34A" }),
          ],
          shading: { fill: totalNC > 0 ? "FFF7F2" : "F0FDF4", type: ShadingType.CLEAR },
        }),
      );

      for (const a of catAnswers) {
        const photos = parsePhotos(a.photos);
        const photoParagraphs: any[] = [];

        for (const photoUrl of photos) {
          const filePath = resolvePhotoPath(photoUrl);
          if (!filePath) continue;
          try {
            const imgBuffer = fs.readFileSync(filePath);
            photoParagraphs.push(
              new Paragraph({
                children: [
                  new ImageRun({
                    data: imgBuffer,
                    transformation: { width: 200, height: 150 },
                    type: "jpg",
                  }),
                ],
              })
            );
          } catch {}
        }

        categoryRows.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 70, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({ children: [new TextRun({ text: a.questionText, size: 18 })] }),
                      ...(a.notes ? [new Paragraph({ children: [new TextRun({ text: `Not: ${a.notes}`, italics: true, color: "888888", size: 16 })] })] : []),
                    ],
                  }),
                  new TableCell({
                    width: { size: 15, type: WidthType.PERCENTAGE },
                    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `${a.nonConformityCount} kusur`, bold: true, color: a.nonConformityCount > 0 ? "DC2626" : "16A34A", size: 18 })] })],
                  }),
                  new TableCell({
                    width: { size: 15, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `${a.score}/${a.maxScore}`, bold: true, size: 18 })] }),
                      ...photoParagraphs,
                    ],
                  }),
                ],
              }),
            ],
          })
        );
      }
    }

    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "PUTZMEISTER BETON POMPA A.Ş.", bold: true, size: 28, color: headerBg })] }),
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "6S DENETİM RAPORU", bold: true, size: 22, color: orangeColor })] }),
          new Paragraph({ children: [new TextRun({ text: "" })] }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({ children: [
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Bölüm", bold: true })] })], shading: { fill: "F5F5F5", type: ShadingType.CLEAR } }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: audit.departmentName })] })] }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Denetçi", bold: true })] })], shading: { fill: "F5F5F5", type: ShadingType.CLEAR } }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: audit.auditorName })] })] }),
              ]}),
              new TableRow({ children: [
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Tarih", bold: true })] })], shading: { fill: "F5F5F5", type: ShadingType.CLEAR } }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: audit.auditDate })] })] }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Toplam Puan", bold: true })] })], shading: { fill: "F5F5F5", type: ShadingType.CLEAR } }),
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: `${pct} puan — ${audit.totalScore}/${audit.maxTotalScore} (${statusLabel})`, bold: true, color: pct >= 75 ? "16A34A" : pct >= 50 ? "D97706" : "DC2626" })] })] }),
              ]}),
            ],
          }),
          new Paragraph({ children: [new TextRun({ text: "" })] }),
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: "KATEGORİ BAZLI DETAYLAR", bold: true, size: 22, color: headerBg })] }),

          ...categoryRows,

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
      { width: 5 },
      { width: 22 },
      { width: 50 },
      { width: 16 },
      { width: 12 },
      { width: 20 },
      { width: 15 },
    ];

    ws.mergeCells("A1:G1");
    ws.getCell("A1").value = "PUTZMEISTER BETON POMPA A.Ş. — 6S DENETİM RAPORU";
    ws.getCell("A1").font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } };
    ws.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1C1C1C" } };
    ws.getCell("A1").alignment = { horizontal: "center", vertical: "middle" };
    ws.getRow(1).height = 32;

    const infoData = [
      ["Bölüm", audit.departmentName, "Denetçi", audit.auditorName],
      ["Tarih", audit.auditDate, "Toplam Puan", `${pct} puan — ${audit.totalScore}/${audit.maxTotalScore}`],
    ];
    infoData.forEach((row, ri) => {
      const wsRow = ws.getRow(ri + 2);
      wsRow.values = ["", ...row.flatMap((v, i) => i % 2 === 0 ? [v] : [v, ""])];
      ws.mergeCells(`B${ri + 2}:C${ri + 2}`);
      ws.mergeCells(`D${ri + 2}:G${ri + 2}`);
      wsRow.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF5F5F5" } };
      wsRow.getCell(2).font = { bold: true };
      wsRow.getCell(4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF5F5F5" } };
      wsRow.getCell(4).font = { bold: true };
    });

    ws.addRow([]);

    const headerRow = ws.addRow(["#", "Kategori", "Soru", "Uygunsuzluk Sayısı", "Kategori Puanı", "Not", "Fotoğraf Sayısı"]);
    headerRow.eachCell(cell => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF26522" } };
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    });
    ws.getRow(5).height = 22;

    // Group by category for category scores
    const catNCMap = new Map<string, number>();
    audit.answers.forEach(a => {
      const cat = a.questionCategory || "unknown";
      catNCMap.set(cat, (catNCMap.get(cat) ?? 0) + (a.nonConformityCount || 0));
    });

    let rowIdx = 0;
    audit.answers.forEach((a) => {
      rowIdx++;
      const photos = parsePhotos(a.photos);
      const catNC = catNCMap.get(a.questionCategory || "unknown") ?? 0;
      const catScore = Math.max(0, 10 - catNC);

      const row = ws.addRow([
        rowIdx,
        CATEGORY_LABELS[a.questionCategory] || a.questionCategory,
        a.questionText,
        a.nonConformityCount,
        `${catScore}/10`,
        a.notes || "",
        photos.length,
      ]);

      const fill = { type: "pattern" as const, pattern: "solid" as const, fgColor: { argb: rowIdx % 2 === 0 ? "FFFFFFFF" : "FFFAFAFA" } };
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
      row.getCell(7).alignment = { horizontal: "center", vertical: "middle" };
      if (photos.length > 0) {
        row.getCell(7).font = { bold: true, color: { argb: "FFF26522" } };
      }
      row.height = 20;
    });

    ws.addRow([]);
    const sumRow = ws.addRow(["", "", "TOPLAM PUAN", audit.totalScore, `${pct} puan`, "", ""]);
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

// ───── PDF Export ──────────────────────────────────────────────────────────
router.get("/:id/export/pdf", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const audit = await fetchAuditData(id);
    if (!audit) { res.status(404).json({ error: "Not found" }); return; }

    const pct = Math.round(Number(audit.scorePercentage));
    const statusLabel = pct >= 90 ? "MÜKEMMEl" : pct >= 75 ? "İYİ" : pct >= 50 ? "ORTA" : "KRİTİK";

    const doc = new PDFDocument({ margin: 40, size: "A4" });
    const filename = `putzmeister-6s-denetim-${audit.auditDate}-${id}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    doc.pipe(res);

    const W = doc.page.width - 80;
    const ORANGE = "#F26522";
    const DARK = "#1C1C1C";
    const GREEN = "#16A34A";
    const RED = "#DC2626";

    // ── Header ──
    doc.rect(40, 40, W, 50).fill(DARK);
    doc.fillColor("white").fontSize(14).font("Helvetica-Bold")
      .text("PUTZMEISTER BETON POMPA A.Ş.", 50, 52, { width: W - 20 });
    doc.fillColor(ORANGE).fontSize(10)
      .text("6S DENETİM RAPORU", 50, 70, { width: W - 20 });

    // ── Info table ──
    doc.fillColor(DARK);
    let y = 105;
    const infoItems = [
      ["Bölüm", audit.departmentName, "Denetçi", audit.auditorName],
      ["Tarih", audit.auditDate, "Toplam Puan", `${pct} puan (${statusLabel}) — ${audit.totalScore}/${audit.maxTotalScore}`],
    ];

    infoItems.forEach(row => {
      doc.rect(40, y, W / 2 - 2, 20).fill("#F5F5F5");
      doc.rect(40 + W / 2, y, W / 2 - 2, 20).fill("#F5F5F5");
      doc.fillColor(DARK).fontSize(9).font("Helvetica-Bold")
        .text(row[0], 44, y + 5, { width: W / 4 - 4 });
      doc.font("Helvetica").text(row[1], 44 + W / 4, y + 5, { width: W / 4 - 4 });
      doc.font("Helvetica-Bold").text(row[2], 44 + W / 2, y + 5, { width: W / 4 - 4 });
      doc.font("Helvetica").fillColor(pct >= 75 ? GREEN : RED)
        .text(row[3], 44 + 3 * W / 4, y + 5, { width: W / 4 - 4 });
      doc.fillColor(DARK);
      y += 22;
    });

    y += 10;
    doc.rect(40, y, W, 22).fill(ORANGE);
    doc.fillColor("white").fontSize(10).font("Helvetica-Bold")
      .text("KATEGORİ BAZLI DETAYLAR", 46, y + 6, { width: W });
    y += 28;

    // ── Category groups ──
    const grouped = new Map<string, typeof audit.answers>();
    audit.answers.forEach(a => {
      const cat = a.questionCategory || "unknown";
      if (!grouped.has(cat)) grouped.set(cat, []);
      grouped.get(cat)!.push(a);
    });

    for (const [cat, catAnswers] of grouped) {
      const totalNC = catAnswers.reduce((s, a) => s + (a.nonConformityCount || 0), 0);
      const catScore = Math.max(0, 10 - totalNC);
      const catLabel = CATEGORY_LABELS[cat] || cat;

      if (y > doc.page.height - 100) { doc.addPage(); y = 40; }

      // Category header
      const catColor = totalNC > 0 ? "#FFF7F2" : "#F0FDF4";
      const catBorder = totalNC > 0 ? ORANGE : GREEN;
      doc.rect(40, y, W, 22).fill(catColor).stroke(catBorder);
      doc.fillColor(catBorder).fontSize(9).font("Helvetica-Bold")
        .text(`${catLabel}   |   Toplam Kusur: ${totalNC}   |   Kategori Puanı: ${catScore}/10`, 46, y + 6, { width: W - 10 });
      y += 26;

      for (const a of catAnswers) {
        const photos = parsePhotos(a.photos);
        const questionHeight = 18 + (a.notes ? 14 : 0);
        const photosHeight = photos.length > 0 ? Math.ceil(photos.length / 3) * 105 + 16 : 0;
        const totalH = questionHeight + photosHeight + 6;

        if (y + totalH > doc.page.height - 40) { doc.addPage(); y = 40; }

        // Question row
        doc.rect(40, y, W - 80, questionHeight).fill("#FAFAFA");
        doc.rect(W - 38, y, 40, questionHeight).fill("#F0F0F0");
        doc.rect(W + 2, y, 38, questionHeight).fill("#F0F0F0");

        doc.fillColor(DARK).fontSize(8).font("Helvetica")
          .text(a.questionText, 44, y + 4, { width: W - 88, lineBreak: false });

        if (a.notes) {
          doc.fillColor("#888888").fontSize(7).font("Helvetica-Oblique")
            .text(`Not: ${a.notes}`, 44, y + 15, { width: W - 88, lineBreak: false });
        }

        doc.fillColor(a.nonConformityCount > 0 ? RED : GREEN).fontSize(9).font("Helvetica-Bold")
          .text(`${a.nonConformityCount}`, W - 36, y + 4, { width: 36, align: "center" });

        doc.fillColor(DARK).fontSize(9).font("Helvetica-Bold")
          .text(`${catScore}/10`, W + 4, y + 4, { width: 34, align: "center" });

        y += questionHeight + 4;

        // Photos
        if (photos.length > 0) {
          doc.fillColor("#6B7280").fontSize(7).font("Helvetica")
            .text(`Uygunsuzluk Fotoğrafları (${photos.length}):`, 44, y);
          y += 12;

          let photoX = 44;
          let photoRowH = 0;

          for (const photoUrl of photos) {
            const filePath = resolvePhotoPath(photoUrl);
            if (!filePath) continue;

            if (photoX + 120 > W + 40) {
              photoX = 44;
              y += photoRowH + 4;
              photoRowH = 0;
              if (y > doc.page.height - 140) { doc.addPage(); y = 40; }
            }

            try {
              doc.image(filePath, photoX, y, { width: 115, height: 90 });
              doc.rect(photoX, y, 115, 90).stroke("#E5E7EB");
              photoX += 120;
              photoRowH = 90;
            } catch {}
          }

          if (photoRowH > 0) y += photoRowH + 8;
        }

        y += 4;
      }

      y += 6;
    }

    // ── Footer ──
    if (audit.notes) {
      if (y > doc.page.height - 80) { doc.addPage(); y = 40; }
      doc.fillColor(DARK).fontSize(9).font("Helvetica-Bold").text("Genel Notlar:", 40, y);
      y += 14;
      doc.fillColor("#444444").fontSize(8).font("Helvetica-Oblique")
        .text(audit.notes, 40, y, { width: W });
      y += 20;
    }

    doc.fillColor("#888888").fontSize(7).font("Helvetica")
      .text(`Rapor Tarihi: ${new Date().toLocaleDateString("tr-TR")}`, 40, doc.page.height - 30, { width: W, align: "right" });

    doc.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Export failed" });
  }
});

export default router;
