import express from "express";
import cors from "cors";
import helmet from "helmet";

const app = express();

app.use(helmet());
app.use(cors({ origin: "http://localhost:3000" }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.listen(3001, () => console.log('Server started on port 3001'));