import mongoose from "mongoose";

const monitorSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    url: { type: String, required: true },
    intervalSec: { type: Number, default: 60, min: 30 },
    timeoutMs: { type: Number, default: 10000 },
    active: { type: Boolean, default: true },
    currentStatus: { type: String, enum: ["up", "down", "unknown"], default: "unknown" },
    lastStatusCode: Number,
    lastLatencyMs: Number,
    lastCheckedAt: Date,
    lastStatusChangeAt: Date,
  },
  { timestamps: true }
);

export default mongoose.model("Monitor", monitorSchema);