import { NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { partnerBoard, partnerMessages, partnershipMembers, partnerships, users } from "@/db/schema";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const code = () => Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, "X");

async function membersOf(ids: number[]) {
  if (!ids.length) return [];
  return db
    .select({
      partnershipId: partnershipMembers.partnershipId,
      id: users.id,
      displayName: users.displayName,
      avatar: users.avatar,
      xp: users.xp,
      streak: users.streak,
      memorizedCount: users.memorizedCount,
    })
    .from(partnershipMembers)
    .innerJoin(users, eq(users.id, partnershipMembers.userId))
    .where(inArray(partnershipMembers.partnershipId, ids));
}

export async function GET() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const mine = await db
    .select({ p: partnerships })
    .from(partnershipMembers)
    .innerJoin(partnerships, eq(partnerships.id, partnershipMembers.partnershipId))
    .where(eq(partnershipMembers.userId, u.id))
    .orderBy(desc(partnerships.id));
  const ids = mine.map((m) => m.p.id);
  const mem = await membersOf(ids);
  const rooms = mine.map((m) => ({ ...m.p, members: mem.filter((x) => x.partnershipId === m.p.id) }));

  const board = await db
    .select({
      id: partnerBoard.id,
      userId: partnerBoard.userId,
      title: partnerBoard.title,
      details: partnerBoard.details,
      level: partnerBoard.level,
      goal: partnerBoard.goal,
      timePref: partnerBoard.timePref,
      createdAt: partnerBoard.createdAt,
      displayName: users.displayName,
      avatar: users.avatar,
    })
    .from(partnerBoard)
    .innerJoin(users, eq(users.id, partnerBoard.userId))
    .orderBy(desc(partnerBoard.id))
    .limit(40);
  return NextResponse.json({ rooms, board: board.map((b) => ({ ...b, mine: b.userId === u.id })), me: u.id });
}

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "سجّل الدخول أولاً" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const action = String(b.action || "");

  async function createRoom(name: string, others: number[] = []) {
    let c = code();
    for (let i = 0; i < 5; i++) {
      const ex = await db.select({ id: partnerships.id }).from(partnerships).where(eq(partnerships.code, c)).limit(1);
      if (!ex.length) break;
      c = code();
    }
    const [p] = await db.insert(partnerships).values({ code: c, name, createdBy: u!.id }).returning();
    await db.insert(partnershipMembers).values([u!.id, ...others].map((userId) => ({ partnershipId: p.id, userId })));
    await db.insert(partnerMessages).values({ partnershipId: p.id, userId: u!.id, kind: "text", body: "بسم الله، بدأنا رحلة الحفظ معاً 🌱 اللهم أعنّا" });
    return p;
  }

  if (action === "create") {
    const name = String(b.name || "").trim().slice(0, 70) || "رفقاء الحفظ";
    const p = await createRoom(name);
    return NextResponse.json({ id: p.id });
  }

  if (action === "join") {
    const c = String(b.code || "").trim().toUpperCase();
    const [p] = await db.select().from(partnerships).where(eq(partnerships.code, c)).limit(1);
    if (!p) return NextResponse.json({ error: "الكود غير صحيح" }, { status: 404 });
    const mem = await db.select().from(partnershipMembers).where(eq(partnershipMembers.partnershipId, p.id));
    if (mem.some((m) => m.userId === u.id)) return NextResponse.json({ id: p.id });
    if (mem.length >= 6) return NextResponse.json({ error: "المجموعة مكتملة (٦ أعضاء)" }, { status: 400 });
    await db.insert(partnershipMembers).values({ partnershipId: p.id, userId: u.id });
    await db.insert(partnerMessages).values({ partnershipId: p.id, userId: u.id, kind: "text", body: `انضممتُ إلى المجموعة، السلام عليكم 👋` });
    return NextResponse.json({ id: p.id });
  }

  if (action === "post") {
    const title = String(b.title || "").trim().slice(0, 100);
    if (title.length < 3) return NextResponse.json({ error: "اكتب عنواناً للإعلان" }, { status: 400 });
    await db.insert(partnerBoard).values({
      userId: u.id,
      title,
      details: String(b.details || "").slice(0, 500),
      level: String(b.level || "مبتدئ").slice(0, 20),
      goal: String(b.goal || "").slice(0, 60),
      timePref: String(b.timePref || "").slice(0, 40),
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "unpost") {
    await db.delete(partnerBoard).where(and(eq(partnerBoard.id, Number(b.id)), eq(partnerBoard.userId, u.id)));
    return NextResponse.json({ ok: true });
  }

  if (action === "connect") {
    const [post] = await db.select().from(partnerBoard).where(eq(partnerBoard.id, Number(b.id))).limit(1);
    if (!post) return NextResponse.json({ error: "الإعلان غير موجود" }, { status: 404 });
    if (post.userId === u.id) return NextResponse.json({ error: "هذا إعلانك أنت 🙂" }, { status: 400 });
    const [other] = await db.select().from(users).where(eq(users.id, post.userId)).limit(1);
    const p = await createRoom(`${u.displayName} و ${other.displayName}`, [post.userId]);
    await db.insert(partnerMessages).values({
      partnershipId: p.id,
      userId: u.id,
      kind: "text",
      body: `السلام عليكم ${other.displayName}، رأيتُ إعلانك «${post.title}» وأودّ أن نحفظ معاً 🤝`,
    });
    return NextResponse.json({ id: p.id });
  }

  if (action === "leave") {
    await db.delete(partnershipMembers).where(and(eq(partnershipMembers.partnershipId, Number(b.id)), eq(partnershipMembers.userId, u.id)));
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "bad request" }, { status: 400 });
}
