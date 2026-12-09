import {pagination} from "../../common/pagination.js";
import imageService from "./image.service.js";

class ImageController {
  async list(req, res) {
    const {page, limit, skip} = pagination(req.query);
    const {items, total} = await imageService.list({skip, limit});
    res.json({items, total, page, limit});
  }

  async create(req, res) {
    res.status(201).json(await imageService.create(req.file, req.user.id));
  }

  async remove(req, res) {
    await imageService.remove(req.params.id);
    res.status(204).end();
  }
}

export default new ImageController();
