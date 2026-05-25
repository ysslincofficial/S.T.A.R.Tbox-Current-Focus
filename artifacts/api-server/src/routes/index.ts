import { Router, type IRouter } from "express";
import healthRouter from "./health";
import synthesizeRouter from "./synthesize";
import intelligenceRouter from "./intelligence";
import designRouter from "./design";

const router: IRouter = Router();

router.use(healthRouter);
router.use(synthesizeRouter);
router.use(intelligenceRouter);
router.use(designRouter);

export default router;
