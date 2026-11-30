import mongoose from "mongoose";

const checkSchema = new mongoose.Schema(
  {
    monitorId: { type: mongoose.Schema.Types.ObjectId, required: true },
    ts: { type: Date, required: true },
    statusCode: Number,
    latencyMs: Number,
    up: Boolean,
    error: String,
  },
  {
    timeseries: { timeField: "ts", metaField: "monitorId", granularity: "minutes" },
    expireAfterSeconds: 60 * 60 * 24 * 30,
  }
);

export default mongoose.model("CheckResult", checkSchema);