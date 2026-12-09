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
