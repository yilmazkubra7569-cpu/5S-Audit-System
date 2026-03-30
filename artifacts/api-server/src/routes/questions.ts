import { Router, type IRouter } from "express";
import { db, questionsTable } from "@workspace/db";
import { eq, and, isNull, or } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const createQuestionSchema = z.object({
  departmentId: z.number().optional().nullable(),
  category: z.enum(["seiri", "seiton", "seiso", "seiketsu", "shitsuke"]),
  text: z.string().min(1),
  maxScore: z.number().int().min(1).default(10),
  orderIndex: z.number().int().default(0),
  isGlobal: z.boolean().default(false),
});

router.get("/", async (req, res) => {
  try {
    const departmentId = req.query.departmentId ? parseInt(req.query.departmentId as string) : undefined;

    let questions;
    if (departmentId !== undefined) {
      questions = await db
        .select()
        .from(questionsTable)
        .where(
          or(
            eq(questionsTable.departmentId, departmentId),
            eq(questionsTable.isGlobal, true)
          )
        )
        .orderBy(questionsTable.orderIndex, questionsTable.id);
    } else {
      questions = await db
        .select()
        .from(questionsTable)
        .orderBy(questionsTable.orderIndex, questionsTable.id);
    }

    res.json(questions);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = createQuestionSchema.parse(req.body);
    const [question] = await db.insert(questionsTable).values(body).returning();
    res.status(201).json(question);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors });
      return;
    }
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = createQuestionSchema.parse(req.body);
    const [question] = await db
      .update(questionsTable)
      .set(body)
      .where(eq(questionsTable.id, id))
      .returning();
    if (!question) {
      res.status(404).json({ error: "Question not found" });
      return;
    }
    res.json(question);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors });
      return;
    }
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(questionsTable).where(eq(questionsTable.id, id));
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
