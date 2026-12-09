// Creates a panel user, or sets a new password (and signs out every device) if the
// email already exists. Public registration is closed, so this is how users are added.
// Usage: npm run create-user -- <email> <name>   (the password is asked for)
import readline from "node:readline/promises";
import {Writable} from "node:stream";
import mongoose from "mongoose";
import {matchedData, validationResult} from "express-validator";
import config from "../src/config/env.js";
import {newUser} from "../src/modules/auth/auth.validators.js";
import authService from "../src/modules/auth/auth.service.js";

const [email, userName] = process.argv.slice(2);
if (!email || !userName) {
  console.error("Usage: npm run create-user -- <email> <name>");
  process.exit(1);
}

const password = await askHidden("Password: ");

// The same rules the API would apply.
const req = {body: {email, userName, password}};
await Promise.all(newUser.map((rule) => rule.run(req)));
const errors = validationResult(req);
if (!errors.isEmpty()) {
  errors.array().forEach((e) => console.error(`- ${e.msg}`));
  process.exit(1);
}

await mongoose.connect(config.dbUrl);
try {
  const {user, created} = await authService.upsertUser(matchedData(req));
  console.log(`${created ? "User created" : "Password updated, all sessions closed"}: ${user.email}`);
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
