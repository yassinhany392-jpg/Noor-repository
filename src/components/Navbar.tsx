"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useApp } from "./AppProvider";
import { levelOf } from "@/lib/state";
import { computeStreak } from "@/lib/state";

const LINKS = [
  { href: "/quran", label: "المصحف" },
  { href: "/hifz", label: "طرق الحفظ" },
  { href: "/revision", label: "المراجعة" },
  { href: "/partners", label: "رفيق الحفظ" },
  { href: "/compete", label: "المسابقات" },
  { href: "/hadith", label: "الأحاديث" },
  { href: "/tools", label: "أدوات" },
];

export default function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const { user, state, openAuth, logout, update } = useApp();
  const lv = levelOf(state.xp);
  const streak = computeStreak(state.act);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--card)]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2 font-black text-xl">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-900 text-lg text-amber-300 shadow">ن</span>
          <span className="title-grad hidden sm:inline">نور الحفظ</span>
        </Link>
        <nav className="hidden lg:flex items-center gap-1 mr-4">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-lg px-3 py-1.5 text-sm font-bold transition ${
                path.startsWith(l.href) ? "bg-emerald-700 text-white" : "hover:bg-[var(--soft)]"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex-1" />
        <Link href="/dashboard" className="hidden sm:flex items-center gap-2 chip hover:brightness-95" title="لوحتي">
          <span>🔥 {streak}</span>
          <span>⭐ {state.xp}</span>
          <span>م{lv.lvl}</span>
        </Link>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => update((s) => ({ ...s, settings: { ...s.settings, dark: !s.settings.dark } }))}
          aria-label="تبديل الوضع"
        >
          {state.settings.dark ? "☀️" : "🌙"}
        </button>
        {user ? (
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="btn btn-ghost btn-sm">
              {user.avatar} {user.displayName}
            </Link>
            <button className="btn btn-ghost btn-sm hidden sm:flex" onClick={logout}>
              خروج
            </button>
          </div>
        ) : (
          <button className="btn btn-primary btn-sm" onClick={() => openAuth("login")}>
            دخول / تسجيل
          </button>
        )}
        <button className="lg:hidden btn btn-ghost btn-sm" onClick={() => setOpen(!open)} aria-label="القائمة">
          ☰
        </button>
      </div>
      {open && (
        <div className="lg:hidden border-t border-[var(--border)] bg-[var(--card)] px-4 py-3 grid grid-cols-2 gap-2">
          {[{ href: "/dashboard", label: "لوحتي 📊" }, ...LINKS].map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="soft px-3 py-2 text-center font-bold">
              {l.label}
            </Link>
          ))}
          {user && (
            <button className="soft px-3 py-2 font-bold" onClick={logout}>
              تسجيل الخروج
            </button>
          )}
        </div>
      )}
    </header>
  );
}
