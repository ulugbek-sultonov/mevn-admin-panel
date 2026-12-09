// Creates a panel user, or sets a new password if the email already exists.
// Public registration is closed, so this is the only way to add users.
// Usage: npm run create-user -- <email> <name>   (the password is asked for)
import dotenv from "dotenv";
import readline from "node:readline/promises";
import {Writable} from "node:stream";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import {validationResult} from "express-validator";
import UserModel from "../models/user.model.js";
import {registerValidator, loginValidator} from "../validators/auth.validator.js";

dotenv.config();

const [email, userName] = process.argv.slice(2);
if (!email || !userName) {
  console.error("Usage: npm run create-user -- <email> <name>");
  process.exit(1);
}

const password = await askHidden("Password: ");

// Same rules as the old register endpoint.
const check = {body: {email, password}};
await Promise.all(registerValidator.map((rule) => rule.run(check)));
const errors = validationResult(check);
if (!errors.isEmpty()) {
  errors.array().forEach((e) => console.error(`- ${e.msg}`));
  process.exit(1);
}

// Login sanitizes email and password (normalizeEmail, trim, escape) before
// comparing, so store them in exactly the form login will look up.
const login = {body: {email, password}};
await Promise.all(loginValidator.map((rule) => rule.run(login)));

await mongoose.connect(process.env.DB_URL);
try {
  const existed = await UserModel.exists({email: login.body.email});
  await UserModel.findOneAndUpdate(
    {email: login.body.email},
    {
      userName,
      password: await bcrypt.hash(login.body.password, 10),
      isActivated: true,
    },
    {upsert: true}
  );
  console.log(`${existed ? "Password updated" : "User created"}: ${login.body.email}`);
} finally {
  await mongoose.disconnect();
}

async function askHidden(question) {
  process.stdout.write(question);
  // readline echoes typed keys to its output, so give it one that discards them.
  const muted = new Writable({write: (chunk, encoding, done) => done()});
  const rl = readline.createInterface({
    input: process.stdin,
    output: muted,
    terminal: Boolean(process.stdin.isTTY),
  });
  rl.on("SIGINT", () => process.exit(130)); // Ctrl+C, stdin is in raw mode
  const answer = await rl.question("");
  rl.close();
  process.stdout.write("\n");
  return answer;
}
