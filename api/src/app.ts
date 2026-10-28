import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import { router as apiRouter } from "./routers/index.router.ts";

export const app: Express = express();

app.use(helmet());
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

app.use("/api", apiRouter);
