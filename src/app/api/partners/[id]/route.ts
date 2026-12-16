import { NextResponse } from "next/server";
import { and, asc, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { partnerMessages, partnershipMembers, partnerships, users } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { today } from "@/lib/arabic";
import type { AppState } from "@/lib/state";

export const dynamic = "force-dynamic";

async function guard(pid: number, uid: number) {
  const r = await db
    .select()
    .from(partnershipMembers)
    .where(and(eq(partnershipMembers.partnershipId, pid), eq(partnershipMembers.userId, uid)))
    .limit(1);
  return r.length > 0;
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const pid = Number((await ctx.params).id);
  if (!(await guard(pid, u.id))) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const after = Number(new URL(req.url).searchParams.get("after")) || 0;

  const [p] = await db.select().from(partnerships).where(eq(partnerships.id, pid)).limit(1);
  const mem = await db
    .select({ u: users })
    .from(partnershipMembers)
    .innerJoin(users, eq(users.id, partnershipMembers.userId))
    .where(eq(partnershipMembers.partnershipId, pid));

  const goal = (p.goal || {}) as { s?: number; from?: number; to?: number };
  const members = mem.map(({ u: m }) => {
    const st = (m.state || {}) as Partial<AppState>;
    let goalDone = 0;
    if (goal.s && st.mem) {
      const arr = st.mem[String(goal.s)] || [];
      goalDone = arr.filter((a) => a >= (goal.from || 1) && a <= (goal.to || 999)).length;
    }
    return {
      id: m.id,
      displayName: m.displayName,
      avatar: m.avatar,
      xp: m.xp,
      streak: m.streak,
      memorizedCount: m.memorizedCount,
      activeToday: m.lastActive === today(),
      goalDone,
    };
  });

  let messages;
  if (after) {
    messages = await db.select().from(partnerMessages).where(and(eq(partnerMessages.partnershipId, pid), gt(partnerMessages.id, after))).orderBy(asc(partnerMessages.id)).limit(100);
  } else {
    messages = (await db.select().from(partnerMessages).where(eq(partnerMessages.partnershipId, pid)).orderBy(desc(partnerMessages.id)).limit(80)).reverse();
  }
  return NextResponse.json({ room: { id: p.id, code: p.code, name: p.name, goal: p.goal }, members, messages, me: u.id });
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const pid = Number((await ctx.params).id);
  if (!(await guard(pid, u.id))) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const b = await req.json().catch(() => ({}));

  if (b.action === "goal") {
    const g = b.goal || {};
    const goal = {
      s: Math.min(114, Math.max(1, Number(g.s) || 1)),
      from: Math.max(1, Number(g.from) || 1),
      to: Math.max(1, Number(g.to) || 1),
      deadline: String(g.deadline || "").slice(0, 10),
      note: String(g.note || "").slice(0, 120),
    };
    await db.update(partnerships).set({ goal }).where(eq(partnerships.id, pid));
    await db.insert(partnerMessages).values({ partnershipId: pid, userId: u.id, kind: "goal", body: "حدّد هدفاً جديداً للمجموعة 🎯", meta: goal });
    return NextResponse.json({ ok: true });
  }

  if (b.action === "send") {
    const kind = ["text", "request", "result", "checkin"].includes(b.kind) ? b.kind : "text";
    const body = String(b.body || "").slice(0, 600);
    if (kind === "text" && !body.trim()) return NextResponse.json({ error: "empty" }, { status: 400 });
    const meta = typeof b.meta === "object" && b.meta ? b.meta : {};
    const [m] = await db.insert(partnerMessages).values({ partnershipId: pid, userId: u.id, kind, body, meta }).returning();
    return NextResponse.json({ id: m.id });
  }
  return NextResponse.json({ error: "bad" }, { status: 400 });
}
