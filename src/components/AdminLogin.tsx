"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LogIn } from "lucide-react";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function go(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const db = createClient();
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw error;
      router.push("/admin");
      router.refresh();
    } catch (e: any) {
      setError(e.message ?? "Sign in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={go} className="grid gap-4">
      <div>
        <label className="block text-xs font-bold text-slate-500 mb-1">Email address</label>
        <input
          className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="admin@jnc.com"
          required
        />
      </div>
      <div>
        <label className="block text-xs font-bold text-slate-500 mb-1">Password</label>
        <input
          className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="••••••••"
          required
        />
      </div>
      {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700">{error}</p>}
      <button
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-900 hover:bg-amber-500 disabled:opacity-60"
        disabled={busy}
      >
        <LogIn size={16} />
        {busy ? "Signing in..." : "Sign in to dashboard"}
      </button>
    </form>
  );
}
