import {body, query} from "express-validator";

const dateOrNull = (field) =>
  body(field, "Sana noto'g'ri yoki null bo'lsin")
    .optional()
    .custom((value) => value === null || !Number.isNaN(Date.parse(value)))
    .customSanitizer((value) => (value === null ? null : new Date(value)));

// On create every required field must be present; on update every field is optional.
const productFields = (create) => {
  const required = (chain) => (create ? chain : chain.optional());
  return [
    // body(field, message): the message applies to every check in the chain.
    required(body("title", "Nom 1–200 belgi bo'lsin")).isString().trim().notEmpty().isLength({max: 200}),
    required(body("description", "Tavsif 1–5000 belgi bo'lsin")).isString().trim().notEmpty().isLength({max: 5000}),
    required(body("category", "Kategoriya ID noto'g'ri")).isMongoId(),
    required(body("image", "Rasm ID noto'g'ri")).isMongoId(),
    required(body("price", "Narx 0 yoki undan katta son bo'lsin")).isFloat({min: 0}).toFloat(),
    required(body("size", "O'lcham 1–50 belgi bo'lsin")).isString().trim().notEmpty().isLength({max: 50}),
    body("stock", "Qoldiq 0 yoki undan katta butun son bo'lsin").optional().isInt({min: 0}).toInt(),
    body("isActive", "isActive true yoki false bo'lsin").optional().isBoolean({strict: true}),
    body("discountPercent", "Chegirma 0–100 foiz bo'lsin").optional().isFloat({min: 0, max: 100}).toFloat(),
    dateOrNull("discountStart"),
    dateOrNull("discountEnd"),
  ];
};

export const createProduct = productFields(true);
export const updateProduct = productFields(false);

export const listProducts = [
  query("category", "Kategoriya ID noto'g'ri").optional().isMongoId(),
  query("q", "Qidiruv matni 100 belgidan oshmasin").optional().isString().trim().isLength({max: 100}),
];
