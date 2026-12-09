import {validationResult} from "express-validator";
import HttpError from "../http-error.js";

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(
      HttpError.BadRequestError("Ma'lumotlar noto'g'ri", {
        errors: errors.array({onlyFirstError: true}),
      })
    );
  }
  next();
};
