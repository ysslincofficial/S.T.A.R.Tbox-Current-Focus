import { Router, type IRouter } from "express";
import healthRouter from "./health";
import synthesizeRouter from "./synthesize";

const router: IRouter = Router();

router.use(healthRouter);
router.use(synthesizeRouter);

export default router;
