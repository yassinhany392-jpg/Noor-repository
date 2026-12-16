import { NextResponse } from "next/server";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { quizResults, users } from "@/db/schema";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

function since(period: string) {
  const d = new Date();
  if (period === "today") d.setHours(0, 0, 0, 0);
  else if (period === "week") d.setDate(d.getDate() - 7);
  else if (period === "month") d.setDate(d.getDate() - 30);
  else return null;
  return d;
}

export async function GET(req: Request) {
  const period = new URL(req.url).searchParams.get("period") || "week";
  const from = since(period);
  const me = await currentUser();
  const rows = await db
    .select({
      id: users.id,
      displayName: users.displayName,
      avatar: users.avatar,
      points: sql<number>`coalesce(sum(${quizResults.points}),0)::int`,
      games: sql<number>`count(*)::int`,
      best: sql<number>`max(round(${quizResults.score}::numeric * 100 / nullif(${quizResults.total},0)))::int`,
    })
    .from(quizResults)
    .innerJoin(users, eq(users.id, quizResults.userId))
    .where(from ? gte(quizResults.createdAt, from) : undefined)
    .groupBy(users.id, users.displayName, users.avatar)
    .orderBy(desc(sql`sum(${quizResults.points})`))
    .limit(30);
  return NextResponse.json({ rows, me: me?.id ?? null });
}

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const mode = String(b.mode || "custom").slice(0, 30);
  const total = Math.min(50, Math.max(1, Number(b.total) || 1));
  const score = Math.min(total, Math.max(0, Number(b.score) || 0));
  const scope = String(b.scope || "").slice(0, 80);
  let points = score * 10 + (score === total ? 25 : 0);

  if (mode === "daily") {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const ex = await db
      .select({ id: quizResults.id })
      .from(quizResults)
      .where(and(eq(quizResults.userId, u.id), eq(quizResults.mode, "daily"), gte(quizResults.createdAt, start)))
      .limit(1);
    if (ex.length) points = 0; // only the first daily attempt counts
    else points += 20;
  }
  await db.insert(quizResults).values({ userId: u.id, mode, scope, score, total, points });
  return NextResponse.json({ points });
}
