import {body} from "express-validator";

export const categoryBody = [
  body("name")
    .isString()
    .withMessage("Nom matn bo'lishi kerak")
    .trim()
    .notEmpty()
    .withMessage("Nom kiritilmadi")
    .isLength({max: 100})
    .withMessage("Nom 100 belgidan oshmasin"),
];
