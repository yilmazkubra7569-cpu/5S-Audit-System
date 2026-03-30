import { Router, type IRouter } from "express";
import { db, auditsTable, auditAnswersTable, departmentsTable, questionsTable } from "@workspace/db";
import { eq, and, gte, lte, desc, avg, count, sql } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const createAuditAnswerSchema = z.object({
  questionId: z.number().int(),
  nonConformityCount: z.number().int().min(0),
  notes: z.string().optional().nullable(),
  photos: z.array(z.string()).optional().default([]),
});

const createAuditSchema = z.object({
  departmentId: z.number().int(),
  auditorName: z.string().min(1),
  auditDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  answers: z.array(createAuditAnswerSchema),
  notes: z.string().optional().nullable(),
});

function calcScore(nonConformityCount: number, maxScore: number): number {
  const deduction = nonConformityCount * 2;
  return Math.max(0, maxScore - deduction);
}

router.get("/stats/summary", async (req, res) => {
  try {
    const days = parseInt((req.query.days as string) || "30");
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoffStr = cutoffDate.toISOString().split("T")[0];

    const audits = await db
      .select({
        id: auditsTable.id,
        departmentId: auditsTable.departmentId,
        departmentName: departmentsTable.name,
        departmentColor: departmentsTable.color,
        auditDate: auditsTable.auditDate,
        scorePercentage: auditsTable.scorePercentage,
      })
      .from(auditsTable)
      .innerJoin(departmentsTable, eq(auditsTable.departmentId, departmentsTable.id))
      .where(gte(auditsTable.auditDate, cutoffStr))
      .orderBy(auditsTable.auditDate);

    const departments = await db.select().from(departmentsTable);

    const deptMap = new Map<number, {
      departmentId: number;
      departmentName: string;
      departmentColor: string;
      scores: number[];
      lastAuditDate: string | null;
    }>();

    departments.forEach(d => {
      deptMap.set(d.id, {
        departmentId: d.id,
        departmentName: d.name,
        departmentColor: d.color,
        scores: [],
        lastAuditDate: null,
      });
    });

    const trendMap = new Map<string, number[]>();

    audits.forEach(a => {
      const pct = parseFloat(a.scorePercentage as string);
      if (deptMap.has(a.departmentId)) {
        const deptStat = deptMap.get(a.departmentId)!;
        deptStat.scores.push(pct);
        if (!deptStat.lastAuditDate || a.auditDate > deptStat.lastAuditDate) {
          deptStat.lastAuditDate = a.auditDate;
        }
      }
      const dateKey = a.auditDate;
      if (!trendMap.has(dateKey)) trendMap.set(dateKey, []);
      trendMap.get(dateKey)!.push(pct);
    });

    const departmentStats = Array.from(deptMap.values()).map(d => ({
      departmentId: d.departmentId,
      departmentName: d.departmentName,
      departmentColor: d.departmentColor,
      avgScore: d.scores.length > 0 ? d.scores.reduce((a, b) => a + b, 0) / d.scores.length : 0,
      auditCount: d.scores.length,
      lastAuditDate: d.lastAuditDate,
    }));

    const allScores = audits.map(a => parseFloat(a.scorePercentage as string));
    const avgScore = allScores.length > 0 ? allScores.reduce((a, b) => a + b, 0) / allScores.length : 0;

    const trend = Array.from(trendMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, scores]) => ({
        date,
        avgScore: scores.reduce((a, b) => a + b, 0) / scores.length,
      }));

    res.json({
      totalAudits: audits.length,
      avgScore,
      departmentStats,
      trend,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/", async (req, res) => {
  try {
    const { departmentId, startDate, endDate } = req.query;

    const conditions = [];
    if (departmentId) conditions.push(eq(auditsTable.departmentId, parseInt(departmentId as string)));
    if (startDate) conditions.push(gte(auditsTable.auditDate, startDate as string));
    if (endDate) conditions.push(lte(auditsTable.auditDate, endDate as string));

    const query = db
      .select({
        id: auditsTable.id,
        departmentId: auditsTable.departmentId,
        departmentName: departmentsTable.name,
        departmentColor: departmentsTable.color,
        auditorName: auditsTable.auditorName,
        auditDate: auditsTable.auditDate,
        totalScore: auditsTable.totalScore,
        maxTotalScore: auditsTable.maxTotalScore,
        scorePercentage: auditsTable.scorePercentage,
        createdAt: auditsTable.createdAt,
      })
      .from(auditsTable)
      .innerJoin(departmentsTable, eq(auditsTable.departmentId, departmentsTable.id))
      .orderBy(desc(auditsTable.auditDate), desc(auditsTable.createdAt));

    const audits = conditions.length > 0
      ? await query.where(and(...conditions))
      : await query;

    res.json(audits.map(a => ({
      ...a,
      scorePercentage: parseFloat(a.scorePercentage as string),
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = createAuditSchema.parse(req.body);

    const dept = await db.select().from(departmentsTable).where(eq(departmentsTable.id, body.departmentId)).limit(1);
    if (dept.length === 0) {
      res.status(400).json({ error: "Department not found" });
      return;
    }

    const questionIds = body.answers.map(a => a.questionId);
    const questions = await db.select().from(questionsTable).where(
      sql`${questionsTable.id} = ANY(${sql.raw(`ARRAY[${questionIds.join(",")}]::int[]`)})` 
    );

    const questionMap = new Map(questions.map(q => [q.id, q]));

    let totalScore = 0;
    let maxTotalScore = 0;

    const processedAnswers = body.answers.map(answer => {
      const question = questionMap.get(answer.questionId);
      const maxScore = question?.maxScore ?? 10;
      const score = calcScore(answer.nonConformityCount, maxScore);
      const questionText = question?.text ?? "";
      const questionCategory = question?.category ?? "seiri";
      totalScore += score;
      maxTotalScore += maxScore;
      return {
        questionId: answer.questionId,
        nonConformityCount: answer.nonConformityCount,
        score,
        maxScore,
        notes: answer.notes ?? null,
        questionText,
        questionCategory,
        photos: JSON.stringify(answer.photos ?? []),
      };
    });

    const scorePercentage = maxTotalScore > 0 ? (totalScore / maxTotalScore) * 100 : 0;

    const [audit] = await db
      .insert(auditsTable)
      .values({
        departmentId: body.departmentId,
        auditorName: body.auditorName,
        auditDate: body.auditDate,
        totalScore,
        maxTotalScore,
        scorePercentage: scorePercentage.toFixed(2),
        notes: body.notes ?? null,
      })
      .returning();

    const answers = await db
      .insert(auditAnswersTable)
      .values(processedAnswers.map(a => ({ ...a, auditId: audit.id })))
      .returning();

    res.status(201).json({
      ...audit,
      departmentName: dept[0].name,
      scorePercentage,
      answers,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);

    const [audit] = await db
      .select({
        id: auditsTable.id,
        departmentId: auditsTable.departmentId,
        departmentName: departmentsTable.name,
        auditorName: auditsTable.auditorName,
        auditDate: auditsTable.auditDate,
        totalScore: auditsTable.totalScore,
        maxTotalScore: auditsTable.maxTotalScore,
        scorePercentage: auditsTable.scorePercentage,
        notes: auditsTable.notes,
        createdAt: auditsTable.createdAt,
      })
      .from(auditsTable)
      .innerJoin(departmentsTable, eq(auditsTable.departmentId, departmentsTable.id))
      .where(eq(auditsTable.id, id));

    if (!audit) {
      res.status(404).json({ error: "Audit not found" });
      return;
    }

    const answers = await db
      .select()
      .from(auditAnswersTable)
      .where(eq(auditAnswersTable.auditId, id));

    res.json({
      ...audit,
      scorePercentage: parseFloat(audit.scorePercentage as string),
      answers,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(auditsTable).where(eq(auditsTable.id, id));
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
