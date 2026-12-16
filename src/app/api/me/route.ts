import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { currentUser, publicUser } from "@/lib/auth";
import { computeStreak, memorizedCount, normalizeState } from "@/lib/state";

export const dynamic = "force-dynamic";

export async function GET() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ user: null });
  return NextResponse.json({ user: publicUser(u), state: u.state });
}

export async function PUT(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.state !== "object") return NextResponse.json({ error: "bad" }, { status: 400 });
  if (JSON.stringify(body.state).length > 1_500_000) return NextResponse.json({ error: "too large" }, { status: 413 });
  const state = normalizeState(body.state);
  const days = Object.keys(state.act).sort();
  await db
    .update(users)
    .set({
      state,
      xp: Math.max(0, Math.floor(state.xp)),
      memorizedCount: memorizedCount(state),
      streak: computeStreak(state.act),
      lastActive: days[days.length - 1] ?? null,
    })
    .where(eq(users.id, u.id));
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const displayName = String(body.displayName || u.displayName).trim().slice(0, 50) || u.displayName;
  const avatar = String(body.avatar || u.avatar).slice(0, 8);
  await db.update(users).set({ displayName, avatar }).where(eq(users.id, u.id));
  return NextResponse.json({ ok: true });
}
