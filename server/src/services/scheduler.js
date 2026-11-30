import Monitor from "../models/Monitor.js";
import CheckResult from "../models/CheckResult.js";
import { runCheck } from "./checker.js";

const timers = new Map();
const running = new Set();

export async function loadAll() {
  const monitors = await Monitor.find({ active: true });
  monitors.forEach(schedule);
  console.log(`Scheduled ${monitors.length} monitors`);
}

export function schedule(monitor) {
  unschedule(monitor._id);
  if (!monitor.active) return;
  const id = monitor._id.toString();
  timers.set(id, setInterval(() => execute(id), monitor.intervalSec * 1000));
  execute(id);
}

export function unschedule(monitorId) {
  const id = monitorId.toString();
  clearInterval(timers.get(id));
  timers.delete(id);
}

async function execute(id) {
  if (running.has(id)) return;
  running.add(id);
  try {
    const monitor = await Monitor.findById(id);
    if (!monitor || !monitor.active) return unschedule(id);

    const result = await runCheck(monitor);
    const ts = new Date();
    await CheckResult.create({ monitorId: monitor._id, ts, ...result });

    const status = result.up ? "up" : "down";
    const changed = monitor.currentStatus !== status;

    monitor.currentStatus = status;
    monitor.lastStatusCode = result.statusCode;
    monitor.lastLatencyMs = result.latencyMs;
    monitor.lastCheckedAt = ts;
    if (changed) monitor.lastStatusChangeAt = ts;
    await monitor.save();

    console.log(`[check] ${monitor.name} -> ${status} (${result.statusCode ?? result.error}, ${result.latencyMs}ms)`);
  } catch (err) {
    console.error("Check failed to execute:", err);
  } finally {
    running.delete(id);
  }
}