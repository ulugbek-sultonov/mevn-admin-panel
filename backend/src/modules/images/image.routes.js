import {Router} from "express";
import requireAuth from "../../common/middlewares/auth.js";
import {uploadImage} from "../../common/middlewares/upload.js";
import controller from "./image.controller.js";

const router = Router();

router.get("/", controller.list);
router.post("/", requireAuth, uploadImage("image"), controller.create);
router.delete("/:id", requireAuth, controller.remove);

export default router;
