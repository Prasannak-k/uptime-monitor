import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { requireAuth } from "./middleware/auth.js";
import monitorRoutes from "./routes/monitors.js";
import * as scheduler from "./services/scheduler.js";

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json());

app.get("/health", (_, res) => res.json({ ok: true }));
app.use("/api/monitors", requireAuth, monitorRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

await mongoose.connect(process.env.MONGODB_URI);
console.log("Connected to MongoDB");

await scheduler.loadAll();

app.listen(process.env.PORT, () =>
  console.log(`API running on http://localhost:${process.env.PORT}`)
);