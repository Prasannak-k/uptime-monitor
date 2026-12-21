"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

type Monitor = {
  _id: string;
  name: string;
  url: string;
  intervalSec: number;
  currentStatus: "up" | "down" | "unknown";
  lastStatusCode?: number;
  lastLatencyMs?: number;
};

const dot = { up: "bg-green-500", down: "bg-red-500", unknown: "bg-gray-400" };

export default function Dashboard() {
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [form, setForm] = useState({ name: "", url: "", intervalSec: 60 });
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setMonitors(await api("/api/monitors"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 10000); // temporary: replaced by WebSockets in Milestone 5
    return () => clearInterval(t);
  }, [load]);

  const add = async () => {
    setError("");
    try {
      await api("/api/monitors", { method: "POST", body: JSON.stringify(form) });
      setForm({ name: "", url: "", intervalSec: 60 });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to add");
    }
  };

  const remove = async (id: string) => {
    await api(`/api/monitors/${id}`, { method: "DELETE" });
    setMonitors((prev) => prev.filter((m) => m._id !== id));
  };

  return (
    <>
      <section className="mb-6 flex flex-wrap gap-2">
        <input
          className="rounded border p-2"
          placeholder="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          className="min-w-64 flex-1 rounded border p-2"
          placeholder="example.com or https://api.example.com/health"
          value={form.url}
          onChange={(e) => setForm({ ...form, url: e.target.value })}
        />
        <select
          className="rounded border p-2"
          value={form.intervalSec}
          onChange={(e) => setForm({ ...form, intervalSec: +e.target.value })}
        >
          <option value={30}>30s</option>
          <option value={60}>1 min</option>
          <option value={300}>5 min</option>
        </select>
        <button className="rounded bg-black px-4 text-white" onClick={add}>
          Add
        </button>
      </section>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <ul className="space-y-2">
        {monitors.map((m) => (
          <li key={m._id} className="flex items-center gap-4 rounded border p-3">
            <span className={`h-3 w-3 rounded-full ${dot[m.currentStatus]}`} />
            <div className="flex-1">
              <div className="font-medium">{m.name}</div>
              <div className="text-sm text-gray-500">{m.url}</div>
            </div>
            <div className="text-right text-sm">
              <div>
                {m.lastStatusCode ?? "—"} · {m.lastLatencyMs ?? "—"} ms
              </div>
              <div className="text-gray-500">every {m.intervalSec}s</div>
            </div>
            <button className="text-sm text-red-600 underline" onClick={() => remove(m._id)}>
              Delete
            </button>
          </li>
        ))}
        {monitors.length === 0 && (
          <p className="text-gray-500">No monitors yet. Add one above.</p>
        )}
      </ul>
    </>
  );
}