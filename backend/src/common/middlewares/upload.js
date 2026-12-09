import multer from "multer";
import HttpError from "../http-error.js";

// Checked before the file is sent to Appwrite. 4 MB, not the bucket's 5 MB: Vercel
// functions refuse request bodies over 4.5 MB before our code runs.
const MAX_SIZE = 4_000_000;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"];

const multerSingle = (field) =>
  multer({
    storage: multer.memoryStorage(),
    limits: {fileSize: MAX_SIZE, files: 1},
    fileFilter(req, file, done) {
      if (TYPES.includes(file.mimetype)) return done(null, true);
      done(new HttpError("Faqat rasm yuklash mumkin: jpg, png, webp, gif, svg", 415));
    },
  }).single(field);

// Puts one required image from multipart field `field` into req.file.
export const uploadImage = (field) => [
  multerSingle(field),
  (req, res, next) => next(req.file ? undefined : HttpError.BadRequestError(`"${field}" maydonida rasm yuborilmadi`)),
];
