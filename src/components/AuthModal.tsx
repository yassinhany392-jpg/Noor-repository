"use client";
import { useState } from "react";
import type { User } from "./AppProvider";

export default function AuthModal({
  mode: initial,
  onClose,
  onAuthed,
}: {
  mode: "login" | "register";
  onClose: () => void;
  onAuthed: (u: User, state: unknown) => void;
}) {
  const [mode, setMode] = useState(initial);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: mode, username, password, displayName }),
      });
      const d = await r.json();
      if (!r.ok) setErr(d.error || "حدث خطأ");
      else onAuthed(d.user, d.state);
    } catch {
      setErr("تعذّر الاتصال بالخادم");
    }
    setBusy(false);
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="card w-full max-w-md p-6 space-y-4">
        <div className="text-center">
          <div className="text-4xl mb-1">🕌</div>
          <h2 className="text-2xl font-extrabold text-emerald-800 dark:text-emerald-300">{mode === "login" ? "تسجيل الدخول" : "إنشاء حساب جديد"}</h2>
          <p className="text-sm opacity-70 mt-1">احفظ تقدّمك، وشارك رفيق الحفظ، وتنافس في لوحة الشرف</p>
        </div>
        {mode === "register" && (
          <input className="input" placeholder="الاسم الظاهر (مثال: أحمد)" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        )}
        <input className="input" dir="ltr" placeholder="اسم المستخدم (username)" value={username} onChange={(e) => setUsername(e.target.value)} required />
        <input className="input" dir="ltr" type="password" placeholder="كلمة المرور (٦ أحرف على الأقل)" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {err && <div className="text-red-600 text-sm font-semibold">{err}</div>}
        <button disabled={busy} className="btn btn-primary w-full">
          {busy ? "جارٍ التنفيذ..." : mode === "login" ? "دخول" : "إنشاء الحساب"}
        </button>
        <button type="button" className="w-full text-sm text-emerald-700 dark:text-emerald-300 underline" onClick={() => setMode(mode === "login" ? "register" : "login")}>
          {mode === "login" ? "ليس لديك حساب؟ سجّل الآن" : "لديك حساب؟ سجّل الدخول"}
        </button>
      </form>
    </div>
  );
}
