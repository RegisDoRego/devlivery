import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import { router as apiRouter } from "./routers/index.router.ts";
import { notFoundMiddleware } from "./middlewares/not-found.middleware.ts";
import { globalErrorHandler } from "./middlewares/global-error-handler.ts";
import { sessionMiddleware } from "./middlewares/session.middleware.ts";
import { stripeWebhook } from "./controllers/webhook.controller.ts";

export const app: Express = express();

app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    // `||` and not `??`: Compose passes an empty string when CLIENT_URL is missing from .env
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  }),
);
// Avant express.json() : la signature se vérifie sur le corps brut de la requête
app.post(
  "/api/webhooks/stripe",
  express.raw({ type: "application/json" }),
  stripeWebhook,
);
app.use(express.json());

app.use(sessionMiddleware);

app.use("/api", apiRouter);

// Not found middleware
app.use(notFoundMiddleware);

// Global error middleware
app.use(globalErrorHandler);
