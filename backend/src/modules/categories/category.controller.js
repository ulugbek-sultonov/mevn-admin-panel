import {matchedData} from "express-validator";
import categoryService from "./category.service.js";

// Express 5 forwards rejected promises to the error handler, so no try/catch.
class CategoryController {
  async list(req, res) {
    res.json(await categoryService.list());
  }

  async create(req, res) {
    res.status(201).json(await categoryService.create(matchedData(req)));
  }

  async update(req, res) {
    res.json(await categoryService.update(req.params.id, matchedData(req)));
  }

  async remove(req, res) {
    await categoryService.remove(req.params.id);
    res.status(204).end();
  }
}

export default new CategoryController();
