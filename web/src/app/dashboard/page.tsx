"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useSockets } from "@/hooks/useSockets";

type Monitor = {
  _id: string;
  name: string;
  url: string;
  intervalSec: number;
  currentStatus: "up" | "down" | "unknown";
  lastStatusCode?: number | null;
  lastLatencyMs?: number;
};

type Toast = { id: number; message: string; status: "up" | "down" };

const dot = { up: "bg-green-500", down: "bg-red-500", unknown: "bg-gray-400" };

export default function Dashboard() {
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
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
  }, [load]);

  useSockets({
    // runs on first connect and after any reconnect
    connect: () => load(),
    "check:result": (r) =>
      setMonitors((prev) =>
        prev.map((m) =>
          m._id === r.monitorId
            ? {
                ...m,
                currentStatus: r.up ? "up" : "down",
                lastStatusCode: r.statusCode,
                lastLatencyMs: r.latencyMs,
              }
            : m
        )
      ),
    notification: (n) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, message: n.message, status: n.status }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 8000);
    },
  });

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
      <div className="fixed right-4 top-4 z-50 space-y-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded px-4 py-2 text-white shadow ${
              t.status === "down" ? "bg-red-600" : "bg-green-600"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>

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
            <button
              className="text-sm text-red-600 underline"
              onClick={() => remove(m._id)}
            >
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