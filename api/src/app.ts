import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import { router as apiRouter } from "./routers/index.router.ts";
import {notFoundMiddleware} from "./middlewares/not-found.middleware.ts";
import {globalErrorHandler} from "./middlewares/global-error-handler.ts";


export const app: Express = express();

app.use(helmet());
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

app.use("/api", apiRouter);


// Not found middleware
app.use(notFoundMiddleware);

// Global error middleware
app.use(globalErrorHandler);