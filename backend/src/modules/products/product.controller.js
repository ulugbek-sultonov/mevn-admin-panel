import {matchedData} from "express-validator";
import {pagination} from "../../common/pagination.js";
import productService from "./product.service.js";

class ProductController {
  async list(req, res) {
    const {page, limit, skip} = pagination(req.query);
    const {category, q} = matchedData(req, {locations: ["query"]});
    const {items, total} = await productService.list({skip, limit, category, q});
    res.json({items, total, page, limit});
  }

  async get(req, res) {
    res.json(await productService.get(req.params.id));
  }

  async create(req, res) {
    res.status(201).json(await productService.create(matchedData(req), req.user.id));
  }

  async update(req, res) {
    res.json(await productService.update(req.params.id, matchedData(req)));
  }

  async remove(req, res) {
    await productService.remove(req.params.id);
    res.status(204).end();
  }
}

export default new ProductController();
