import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import storageRouter from "./storage";
import ordersRouter from "./orders";
import adminRouter from "./admin";
import adminAgentsRouter from "./adminAgents";
import adminFinanceRouter from "./adminFinance";
import agentsRouter from "./agents";
import settingsRouter from "./settings";
import galleryRouter from "./gallery";
import adminProductsRouter from "./adminProducts";
import discountsRewardsRouter from "./discountsRewards";
import bannersRouter from "./banners";
import seedProductsRouter from "./seedProducts";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(storageRouter);
router.use(ordersRouter);
router.use(adminRouter);
router.use(adminAgentsRouter);
router.use(adminFinanceRouter);
router.use(agentsRouter);
router.use(settingsRouter);
router.use(galleryRouter);
router.use(adminProductsRouter);
router.use(discountsRewardsRouter);
router.use(bannersRouter);
router.use(seedProductsRouter);

export default router;
