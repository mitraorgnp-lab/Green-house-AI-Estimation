"use client";
import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const params = useSearchParams();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password, deviceName: navigator.userAgent.slice(0, 100) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Sign in failed");
      const next = params.get("next");
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
      router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Sign in failed"); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto flex min-h-[75vh] max-w-md items-center px-4">
    <form onSubmit={submit} className="w-full space-y-5 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div><p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">AAGAMI AGRICULTURE OS</p><h1 className="mt-2 text-2xl font-bold text-slate-900">Sign in</h1><p className="mt-1 text-sm text-slate-500">Authorized Owner and Engineer accounts only.</p></div>
      <label className="block text-sm font-medium">Username<input required autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
      <label className="block text-sm font-medium">Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  </main>;
}
