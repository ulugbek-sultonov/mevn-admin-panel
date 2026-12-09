import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import config from "./config/env.js";
import {notFound, errorHandler} from "./common/middlewares/error.js";
import authRouter from "../routes/auth.router.js";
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
// ponytail: Express 5 leaves req.body undefined when there is no body, and the old
// handlers destructure it. Drop this once every route has a validator (phases 2-5).
app.use((req, res, next) => {
  req.body ??= {};
  next();
});

app.use("/api/auth", authRouter);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/images", imageRoutes);
app.use("/api/stats", statsRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
