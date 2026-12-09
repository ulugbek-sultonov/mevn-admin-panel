import {Router} from "express";
import requireAuth, {requirePermission} from "../../common/middlewares/auth.js";
import {uploadImage} from "../../common/middlewares/upload.js";
import controller from "./image.controller.js";

const router = Router();
const canWrite = requirePermission("images.write");

router.get("/", requireAuth, controller.list);
router.post("/", canWrite, uploadImage("image"), controller.create);
router.delete("/:id", canWrite, controller.remove);

export default router;
