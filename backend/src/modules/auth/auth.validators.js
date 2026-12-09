import {body} from "express-validator";

const email = () => body("email", "Yaroqli email kiriting").isEmail().trim().toLowerCase();

// Passwords are stored as typed: no trim, no escape (bcrypt doesn't care about HTML).
// bcrypt reads at most 72 bytes, so longer input is refused rather than cut silently.
const newPassword = (field = "password") =>
  body(field)
    .isString()
    .withMessage("Parol kiritilmadi")
    .bail()
    .isLength({min: 6})
    .withMessage("Parol kamida 6 belgidan iborat bo'lishi kerak")
    .custom((value) => Buffer.byteLength(value) <= 72)
    .withMessage("Parol 72 baytdan oshmasin")
    .matches(/\d/)
    .withMessage("Parol kamida bitta raqamni o'z ichiga olishi kerak")
    .matches(/[A-Z]/)
    .withMessage("Parol kamida bitta katta harfni o'z ichiga olishi kerak");

export const login = [email(), body("password", "Parol kiritilmadi").isString().notEmpty()];

export const forgotPassword = [email()];

export const resetPassword = [body("token", "Havola noto'g'ri").isString().notEmpty(), newPassword()];

// For scripts/create-user.js
export const newUser = [
  email(),
  body("userName", "Ism 1–100 belgi bo'lsin").isString().trim().notEmpty().isLength({max: 100}),
  newPassword(),
];
