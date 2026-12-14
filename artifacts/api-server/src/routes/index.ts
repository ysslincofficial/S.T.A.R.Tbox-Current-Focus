import { Router, type IRouter } from "express";
import healthRouter from "./health";
import synthesizeRouter from "./synthesize";
import sessionRouter from "./session";
import inventoryRouter from "./inventory";
import scrapeRouter from "./scrape";
import searchResourcesRouter from "./search-resources";

const router: IRouter = Router();

router.use(healthRouter);
router.use(synthesizeRouter);
router.use(sessionRouter);
router.use(inventoryRouter);
router.use(scrapeRouter);
router.use(searchResourcesRouter);

export default router;
