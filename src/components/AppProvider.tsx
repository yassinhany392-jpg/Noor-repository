"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { loadQuran, type Quran } from "@/lib/quran";
import { BADGES, defaultState, isEmptyState, normalizeState, type AppState } from "@/lib/state";
import { today } from "@/lib/arabic";
import AuthModal from "./AuthModal";

export type User = {
  id: number;
  username: string;
  displayName: string;
  avatar: string;
  xp: number;
  streak: number;
  memorizedCount: number;
};

type Ctx = {
  quran: Quran | null;
  state: AppState;
  user: User | null;
  ready: boolean;
  update: (fn: (s: AppState) => AppState) => void;
  award: (xp: number, msg?: string) => void;
  notify: (msg: string) => void;
  openAuth: (mode?: "login" | "register") => void;
  onAuthed: (user: User, serverState: unknown) => void;
  logout: () => Promise<void>;
  setMemorized: (surah: number, ayahs: number[], val: boolean) => void;
};

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(AppCtx);
  if (!c) throw new Error("AppProvider missing");
  return c;
};

const LS = "hifz-state-v1";

function merge(a: AppState, b: AppState): AppState {
  const mem: Record<string, number[]> = {};
  for (const k of new Set([...Object.keys(a.mem), ...Object.keys(b.mem)])) {
    mem[k] = Array.from(new Set([...(a.mem[k] || []), ...(b.mem[k] || [])])).sort((x, y) => x - y);
  }
  const act = { ...a.act };
  for (const [k, v] of Object.entries(b.act)) act[k] = Math.max(act[k] || 0, v);
  const hadith = { ...a.hadith };
  for (const [k, v] of Object.entries(b.hadith)) if (!hadith[k] || hadith[k].lvl < v.lvl) hadith[k] = v;
  return {
    ...a,
    mem,
    act,
    hadith,
    srs: { ...b.srs, ...a.srs },
    plan: a.plan || b.plan,
    xp: Math.max(a.xp, b.xp),
    badges: Array.from(new Set([...a.badges, ...b.badges])),
    stats: {
      sessions: Math.max(a.stats.sessions, b.stats.sessions),
      quizzes: Math.max(a.stats.quizzes, b.stats.quizzes),
      perfect: Math.max(a.stats.perfect, b.stats.perfect),
      reviews: Math.max(a.stats.reviews, b.stats.reviews),
      methods: Array.from(new Set([...a.stats.methods, ...b.stats.methods])),
    },
  };
}

export default function AppProvider({ children }: { children: ReactNode }) {
  const [quran, setQuran] = useState<Quran | null>(null);
  const [state, setState] = useState<AppState>(defaultState());
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const [auth, setAuth] = useState<null | "login" | "register">(null);
  const userRef = useRef<User | null>(null);
  const stateRef = useRef(state);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const notify = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  // initial load
  useEffect(() => {
    loadQuran().then(setQuran).catch(() => notify("تعذّر تحميل بيانات المصحف، تحقق من الاتصال"));
    let local: AppState | null = null;
    try {
      const raw = localStorage.getItem(LS);
      if (raw) local = normalizeState(JSON.parse(raw));
    } catch {}
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setUser(d.user);
          let st = normalizeState(d.state);
          if (local && !isEmptyState(local) && isEmptyState(st)) {
            st = local;
            dirty.current = true;
          }
          setState(st);
        } else if (local) setState(local);
      })
      .catch(() => {
        if (local) setState(local);
      })
      .finally(() => setReady(true));
  }, [notify]);

  const flush = useCallback(() => {
    if (!userRef.current || !dirty.current) return;
    dirty.current = false;
    fetch("/api/me", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ state: stateRef.current }),
      keepalive: true,
    }).catch(() => {
      dirty.current = true;
    });
  }, []);

  // persist
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(LS, JSON.stringify(state));
    } catch {}
    if (userRef.current) {
      dirty.current = true;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, 1500);
    }
  }, [state, ready, flush]);

  useEffect(() => {
    const h = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", h);
    return () => document.removeEventListener("visibilitychange", h);
  }, [flush]);

  // theme
  useEffect(() => {
    document.documentElement.classList.toggle("dark", state.settings.dark);
  }, [state.settings.dark]);

  // badges
  useEffect(() => {
    if (!ready) return;
    const fresh = BADGES.filter((b) => !state.badges.includes(b.id) && b.check(state));
    if (fresh.length) {
      setState((s) => ({ ...s, badges: [...s.badges, ...fresh.map((b) => b.id)] }));
      fresh.forEach((b) => notify(`🏆 وسام جديد: ${b.name} ${b.icon}`));
    }
  }, [state, ready, notify]);

  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(s)), []);

  const award = useCallback(
    (xp: number, msg?: string) => {
      const d = today();
      setState((s) => ({ ...s, xp: s.xp + xp, act: { ...s.act, [d]: (s.act[d] || 0) + xp } }));
      notify(msg ? `${msg} (+${xp} ⭐)` : `+${xp} ⭐ نقطة خبرة`);
    },
    [notify],
  );

  const setMemorized = useCallback((surah: number, ayahs: number[], val: boolean) => {
    const d = today();
    setState((s) => {
      const cur = new Set(s.mem[surah] || []);
      let added = 0;
      ayahs.forEach((a) => {
        if (val) {
          if (!cur.has(a)) added++;
          cur.add(a);
        } else cur.delete(a);
      });
      const mem = { ...s.mem };
      if (cur.size) mem[surah] = Array.from(cur).sort((x, y) => x - y);
      else delete mem[surah];
      const xp = added * 3;
      return { ...s, mem, xp: s.xp + xp, act: xp ? { ...s.act, [d]: (s.act[d] || 0) + xp } : s.act };
    });
  }, []);

  const onAuthed = useCallback((u: User, serverState: unknown) => {
    setUser(u);
    userRef.current = u;
    const server = normalizeState(serverState);
    setState((local) => {
      const merged = isEmptyState(server) ? local : isEmptyState(local) ? server : merge(server, local);
      dirty.current = true;
      return merged;
    });
    setAuth(null);
  }, []);

  const logout = useCallback(async () => {
    flush();
    await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) });
    setUser(null);
    userRef.current = null;
    notify("تم تسجيل الخروج");
  }, [flush, notify]);

  const value = useMemo<Ctx>(
    () => ({ quran, state, user, ready, update, award, notify, openAuth: (m = "login") => setAuth(m), onAuthed, logout, setMemorized }),
    [quran, state, user, ready, update, award, notify, onAuthed, logout, setMemorized],
  );

  return (
    <AppCtx.Provider value={value}>
      {children}
      {auth && <AuthModal mode={auth} onClose={() => setAuth(null)} onAuthed={onAuthed} />}
      <div className="fixed bottom-4 left-4 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div key={t.id} className="toast pointer-events-auto rounded-xl bg-emerald-900 text-amber-100 px-4 py-2.5 shadow-xl border border-amber-400/40 text-sm font-semibold">
            {t.msg}
          </div>
        ))}
      </div>
    </AppCtx.Provider>
  );
}
