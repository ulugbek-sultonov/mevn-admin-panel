// Fills the database with the demo catalogue and (re)creates the demo account.
// DELETES every product, category and image first, so point DB_URL at the demo database.
// Usage: npm run seed-demo   (needs DEMO_EMAIL and DEMO_PASSWORD in .env)
import mongoose from "mongoose";
import config from "../src/config/env.js";
import {resetDemo} from "../src/modules/demo/demo.service.js";

await mongoose.connect(config.dbUrl);
try {
  console.log(`Database: ${mongoose.connection.db.databaseName}`);
  console.log("Seeded:", await resetDemo());
} finally {
  await mongoose.disconnect();
}
