import { Router, type IRouter } from "express";
import healthRouter from "./health";
import departmentsRouter from "./departments";
import questionsRouter from "./questions";
import auditsRouter from "./audits";
import uploadsRouter from "./uploads";
import exportsRouter from "./exports";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/departments", departmentsRouter);
router.use("/questions", questionsRouter);
router.use("/audits", auditsRouter);
router.use("/uploads", uploadsRouter);
router.use("/audits", exportsRouter);

export default router;
