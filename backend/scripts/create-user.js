import readline from "node:readline/promises";
import {Writable} from "node:stream";
import mongoose from "mongoose";
import {matchedData, validationResult} from "express-validator";
import config from "../src/config/env.js";
import {newUser} from "../src/modules/auth/auth.validators.js";
import authService from "../src/modules/auth/auth.service.js";
import {ROLES} from "../src/common/permissions.js";

const [email, userName, role] = process.argv.slice(2);
if (!email || !userName || (role && !ROLES.includes(role))) {
  console.error(`Usage: npm run create-user -- <email> <name> [${ROLES.join("|")}]`);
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
  const {user, created} = await authService.upsertUser({...matchedData(req), role});
  console.log(`${created ? "User created" : "Password updated, all sessions closed"}: ${user.email} (${user.role})`);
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
