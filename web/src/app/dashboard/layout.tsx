"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  if (loading || !user) return <p className="p-8">Loading…</p>;

  return (
    <div className="mx-auto max-w-5xl p-6">
      <header className="mb-6 flex items-center justify-between">
        <a href="/dashboard" className="text-xl font-semibold">
          Uptime Monitor
        </a>
        <div className="flex items-center gap-3 text-sm">
          <span>{user.email}</span>
          <button className="underline" onClick={() => signOut(auth)}>
            Sign out
          </button>
        </div>
      </header>
      {children}
    </div>
  );
}