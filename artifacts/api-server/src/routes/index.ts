import { Router, type IRouter } from "express";
import healthRouter from "./health";
import profileRouter from "./profile";
import iptvRouter from "./iptv";

const router: IRouter = Router();

router.use(healthRouter);
router.use(profileRouter);
router.use(iptvRouter);

export default router;
