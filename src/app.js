import express from "express";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger.js";
import productRoutes from "./routes/product.routes.js";
import userRoutes from "./routes/user.routes.js";
import orderRoutes from "./routes/order.routes.js";
import mockRoutes from "./routes/mock.routes.js";
import logRoutes from "./routes/log.routes.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { NotFoundError } from "./errors/AppError.js";
import { ERROR_CODES } from "./errors/errorDictionary.js";
import { HTTP_STATUS } from "./utils/constants.js";
import logger from "./config/logger.js";

const app = express();

app.use(express.json());

app.use((req, res, next) => {
  logger.http(`${req.method} ${req.originalUrl}`);
  next();
});

app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/health", (req, res) => {
  logger.info("Healthcheck solicitado en /health");
  res.status(HTTP_STATUS.OK).json({ status: "ok", service: "shipnow-api" });
});

app.use("/api/products", productRoutes);
app.use("/api/users", userRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/mocks", mockRoutes);
app.use("/api/logs", logRoutes);

app.use((req, res, next) => {
  next(
    new NotFoundError(
      ERROR_CODES.NOT_FOUND,
      `No se encontró la ruta ${req.method} ${req.originalUrl}`
    )
  );
});

app.use(errorHandler);

export default app;