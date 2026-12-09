import {Router} from "express";
import requireAuth from "../../common/middlewares/auth.js";
import {validate} from "../../common/middlewares/validate.js";
import {createProduct, updateProduct, listProducts} from "./product.validators.js";
import controller from "./product.controller.js";

const router = Router();

router.get("/", listProducts, validate, controller.list);
router.get("/:id", controller.get);
router.post("/", requireAuth, createProduct, validate, controller.create);
router.patch("/:id", requireAuth, updateProduct, validate, controller.update);
router.delete("/:id", requireAuth, controller.remove);

export default router;
