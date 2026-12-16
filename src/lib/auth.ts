import crypto from "node:crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";

export function hashPassword(pw: string, salt: string) {
  return crypto.scryptSync(pw, salt, 64).toString("hex");
}

export function newSalt() {
  return crypto.randomBytes(16).toString("hex");
}

export async function createSession(userId: number) {
  const token = crypto.randomBytes(32).toString("hex");
  await db.insert(sessions).values({ token, userId });
  (await cookies()).set("sid", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 120,
  });
}

export async function destroySession() {
  const c = await cookies();
  const token = c.get("sid")?.value;
  if (token) await db.delete(sessions).where(eq(sessions.token, token));
  c.delete("sid");
}

export async function currentUser() {
  const token = (await cookies()).get("sid")?.value;
  if (!token) return null;
  const rows = await db
    .select({ u: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.token, token))
    .limit(1);
  return rows[0]?.u ?? null;
}

export function publicUser(u: typeof users.$inferSelect) {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    avatar: u.avatar,
    xp: u.xp,
    streak: u.streak,
    memorizedCount: u.memorizedCount,
  };
}
