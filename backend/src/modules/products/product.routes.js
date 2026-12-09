import {Router} from "express";
import requireAuth, {requirePermission} from "../../common/middlewares/auth.js";
import {validate} from "../../common/middlewares/validate.js";
import {createProduct, updateProduct, listProducts} from "./product.validators.js";
import controller from "./product.controller.js";

const router = Router();
const canWrite = requirePermission("products.write");

router.get("/", requireAuth, listProducts, validate, controller.list);
router.get("/:id", requireAuth, controller.get);
router.post("/", canWrite, createProduct, validate, controller.create);
router.patch("/:id", canWrite, updateProduct, validate, controller.update);
router.delete("/:id", canWrite, controller.remove);

export default router;
