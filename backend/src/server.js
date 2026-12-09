import mongoose from "mongoose";
import config from "./config/env.js";
import app from "./app.js";

try {
  await mongoose.connect(config.dbUrl);
} catch (error) {
  console.error("MongoDB connection failed:", error.message);
  process.exit(1);
}

const server = app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});

// Finish in-flight requests and close the DB connection on Ctrl+C or a deploy stop.
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  });
}
