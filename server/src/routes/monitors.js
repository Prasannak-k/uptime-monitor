import { Router } from "express";
import mongoose from "mongoose";
import Monitor from "../models/Monitor.js";
import CheckResult from "../models/CheckResult.js";
import * as scheduler from "../services/scheduler.js";

const router = Router();

const normalizeUrl = (input) => {
  if (typeof input !== "string") return null;
  let value = input.trim();
  if (!value) return null;

  // reject other schemes like ftp://, file://
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value) && !/^https?:\/\//i.test(value)) return null;

  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;

  try {
    const u = new URL(value);
    if (!["http:", "https:"].includes(u.protocol)) return null;

    const host = u.hostname;
    const looksValid =
      host === "localhost" ||
      /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
      /^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(host);
    return looksValid ? u.toString() : null;
  } catch {
    return null;
  }
};

router.param("id", (req, res, next, id) =>
  mongoose.isValidObjectId(id) ? next() : res.status(400).json({ error: "Invalid id" })
);

const owned = (req) => Monitor.findOne({ _id: req.params.id, userId: req.user.uid });

// List my monitors
router.get("/", async (req, res) => {
  res.json(await Monitor.find({ userId: req.user.uid }).sort({ createdAt: -1 }));
});

// Create
router.post("/", async (req, res) => {
  const { name, url, intervalSec = 60, timeoutMs = 10000 } = req.body;
  if (!name || !normalizeUrl(url))
    return res.status(400).json({ error: "A name and a valid domain or URL are required" });

  const monitor = await Monitor.create({
    userId: req.user.uid,
    name,
    url: normalizeUrl(url),
    intervalSec: Math.max(30, Number(intervalSec)),
    timeoutMs: Math.min(30000, Number(timeoutMs)),
  });
  scheduler.schedule(monitor);
  res.status(201).json(monitor);
});

// Update
router.patch("/:id", async (req, res) => {
  const monitor = await owned(req);
  if (!monitor) return res.status(404).json({ error: "Not found" });

  const { name, intervalSec, active } = req.body;
  if (name !== undefined) monitor.name = name;
  if (intervalSec !== undefined) monitor.intervalSec = Math.max(30, Number(intervalSec));
  if (active !== undefined) monitor.active = !!active;
  await monitor.save();
  monitor.active ? scheduler.schedule(monitor) : scheduler.unschedule(monitor._id);
  res.json(monitor);
});

// Delete
router.delete("/:id", async (req, res) => {
  const monitor = await owned(req);
  if (!monitor) return res.status(404).json({ error: "Not found" });

  scheduler.unschedule(monitor._id);
  await CheckResult.deleteMany({ monitorId: monitor._id });
  await monitor.deleteOne();
  res.status(204).end();
});



export default router;