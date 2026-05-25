import { Router, type IRouter } from "express";
import healthRouter from "./health";
import synthesizeRouter from "./synthesize";
import intelligenceRouter from "./intelligence";
import designRouter from "./design";
import sessionRouter from "./session";
import inventoryRouter from "./inventory";
import scrapeRouter from "./scrape";

const router: IRouter = Router();

router.use(healthRouter);
router.use(synthesizeRouter);
router.use(intelligenceRouter);
router.use(designRouter);
router.use(sessionRouter);
router.use(inventoryRouter);
router.use(scrapeRouter);

export default router;
