import type { RequestHandler } from "express";
import session from "express-session";

export const sessionMiddleware: RequestHandler = session({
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
});
