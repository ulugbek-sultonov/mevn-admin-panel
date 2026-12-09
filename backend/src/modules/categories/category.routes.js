import {Router} from "express";
import requireAuth from "../../common/middlewares/auth.js";
import {validate} from "../../common/middlewares/validate.js";
import {categoryBody} from "./category.validators.js";
import controller from "./category.controller.js";

const router = Router();

router.get("/", controller.list);
router.post("/", requireAuth, categoryBody, validate, controller.create);
router.patch("/:id", requireAuth, categoryBody, validate, controller.update);
router.delete("/:id", requireAuth, controller.remove);

export default router;
