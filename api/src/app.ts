import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import { router as apiRouter } from "./routers/index.router.ts";
import { notFoundMiddleware } from "./middlewares/not-found.middleware.ts";
import { globalErrorHandler } from "./middlewares/global-error-handler.ts";
import session from "express-session";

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
app.use(express.json());

app.use(
  session({
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: false,
    rolling: true, // renew the cookie on every response: 30 min after the last activity
    // Known limit: default MemoryStore, sessions are lost when the API restarts; use a database store if that hurts
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 30 * 60 * 1000,
    },
  }),
);

app.use("/api", apiRouter);

// Not found middleware
app.use(notFoundMiddleware);

// Global error middleware
app.use(globalErrorHandler);
