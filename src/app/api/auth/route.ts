import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, destroySession, hashPassword, newSalt, publicUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const AVATARS = ["🌙", "⭐", "🕌", "📖", "🌿", "🕋", "🌹", "🦋", "🌴", "☀️", "💎", "🦅"];

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "");

  if (action === "logout") {
    await destroySession();
    return NextResponse.json({ ok: true });
  }

  const username = String(body.username || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!/^[a-z0-9_\u0600-\u06FF]{3,30}$/i.test(username)) {
    return NextResponse.json({ error: "اسم المستخدم يجب أن يكون من ٣ إلى ٣٠ حرفاً (حروف وأرقام و _ فقط)" }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "كلمة المرور يجب ألا تقل عن ٦ أحرف" }, { status: 400 });
  }

  if (action === "register") {
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1);
    if (existing.length) {
      return NextResponse.json({ error: "اسم المستخدم مستخدم بالفعل، اختر اسماً آخر" }, { status: 409 });
    }
    const salt = newSalt();
    const displayName = String(body.displayName || username).trim().slice(0, 50) || username;
    const [u] = await db
      .insert(users)
      .values({
        username,
        displayName,
        passwordHash: hashPassword(password, salt),
        salt,
        avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
      })
      .returning();
    await createSession(u.id);
    return NextResponse.json({ user: publicUser(u), state: u.state });
  }

  if (action === "login") {
    const [u] = await db.select().from(users).where(eq(users.username, username)).limit(1);
    if (!u || hashPassword(password, u.salt) !== u.passwordHash) {
      return NextResponse.json({ error: "اسم المستخدم أو كلمة المرور غير صحيحة" }, { status: 401 });
    }
    await createSession(u.id);
    return NextResponse.json({ user: publicUser(u), state: u.state });
  }

  return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
}
