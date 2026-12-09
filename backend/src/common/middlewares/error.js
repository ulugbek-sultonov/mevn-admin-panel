import mongoose from "mongoose";
import multer from "multer";
import HttpError from "../http-error.js";

export function notFound(req, res, next) {
  next(HttpError.NotFoundError(`${req.method} ${req.originalUrl} topilmadi`));
}

// Every error ends here, so clients always get { message, details }.
// Express treats a 4-argument middleware as the error handler, so `next` stays.
export function errorHandler(err, req, res, next) {
  const {status, message, details = null} = toHttp(err);
  // Unexpected failures only; a deliberate HttpError (e.g. 503 "reset is off") is not a bug.
  if (status >= 500 && !(err instanceof HttpError)) console.error(`${req.method} ${req.originalUrl}`, err);
  res.status(status).json({message, details});
}

function toHttp(err) {
  if (err instanceof HttpError) {
    return {status: err.statusCode, message: err.message, details: err.details};
  }
  if (err instanceof mongoose.Error.CastError) {
    return {status: 400, message: `Noto'g'ri qiymat: ${err.path}`};
  }
  if (err instanceof mongoose.Error.ValidationError) {
    // Same { path, msg } shape as express-validator errors.
    const errors = Object.values(err.errors).map(({path, message}) => ({path, msg: message}));
    return {status: 400, message: "Ma'lumotlar noto'g'ri", details: {errors}};
  }
  if (err?.code === 11000) {
    return {status: 409, message: "Bunday yozuv allaqachon mavjud", details: {fields: Object.keys(err.keyValue ?? {})}};
  }
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") return {status: 413, message: "Fayl hajmi juda katta"};
    return {status: 400, message: `Fayl yuklashda xato: ${err.message}`, details: {field: err.field}};
  }
  // body-parser: malformed JSON or a body over the size limit
  if (err?.type === "entity.parse.failed") return {status: 400, message: "JSON noto'g'ri"};
  if (err?.type === "entity.too.large") return {status: 413, message: "So'rov hajmi juda katta"};

  return {status: 500, message: "Server xatoligi"};
}
