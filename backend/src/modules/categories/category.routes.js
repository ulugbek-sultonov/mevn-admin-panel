import {Router} from "express";
import requireAuth, {requirePermission} from "../../common/middlewares/auth.js";
import {validate} from "../../common/middlewares/validate.js";
import {categoryBody} from "./category.validators.js";
import controller from "./category.controller.js";

const router = Router();
const canWrite = requirePermission("categories.write");

router.get("/", requireAuth, controller.list);
router.post("/", canWrite, categoryBody, validate, controller.create);
router.patch("/:id", canWrite, categoryBody, validate, controller.update);
router.delete("/:id", canWrite, controller.remove);

export default router;
