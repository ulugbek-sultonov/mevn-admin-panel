import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import config from "./config/env.js";
import {notFound, errorHandler} from "./common/middlewares/error.js";
import authRoutes from "./modules/auth/auth.routes.js";
import categoryRoutes from "./modules/categories/category.routes.js";
import productRoutes from "./modules/products/product.routes.js";
import imageRoutes from "./modules/images/image.routes.js";
import statsRoutes from "./modules/stats/stats.routes.js";

// Builds the app without listening, so tests can start it on any port.
const app = express();

app.disable("x-powered-by");
app.use(
  cors({
    origin: config.clientUrl,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/images", imageRoutes);
app.use("/api/stats", statsRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
