import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  jsonb,
  varchar,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 40 }).notNull().unique(),
  displayName: varchar("display_name", { length: 60 }).notNull(),
  avatar: varchar("avatar", { length: 8 }).notNull().default("🌙"),
  passwordHash: text("password_hash").notNull(),
  salt: text("salt").notNull(),
  state: jsonb("state").notNull().default({}),
  memorizedCount: integer("memorized_count").notNull().default(0),
  xp: integer("xp").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  lastActive: varchar("last_active", { length: 10 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  token: varchar("token", { length: 80 }).primaryKey(),
  userId: integer("user_id").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const partnerships = pgTable("partnerships", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 12 }).notNull().unique(),
  name: varchar("name", { length: 80 }).notNull(),
  goal: jsonb("goal").notNull().default({}),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const partnershipMembers = pgTable(
  "partnership_members",
  {
    partnershipId: integer("partnership_id").notNull(),
    userId: integer("user_id").notNull(),
    joinedAt: timestamp("joined_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.partnershipId, t.userId] })],
);

export const partnerMessages = pgTable(
  "partner_messages",
  {
    id: serial("id").primaryKey(),
    partnershipId: integer("partnership_id").notNull(),
    userId: integer("user_id").notNull(),
    kind: varchar("kind", { length: 20 }).notNull().default("text"),
    body: text("body").notNull().default(""),
    meta: jsonb("meta").notNull().default({}),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("pm_room_idx").on(t.partnershipId, t.id)],
);

export const partnerBoard = pgTable("partner_board", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: varchar("title", { length: 100 }).notNull(),
  details: text("details").notNull().default(""),
  level: varchar("level", { length: 20 }).notNull().default("مبتدئ"),
  goal: varchar("goal", { length: 60 }).notNull().default(""),
  timePref: varchar("time_pref", { length: 40 }).notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const quizResults = pgTable(
  "quiz_results",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    mode: varchar("mode", { length: 30 }).notNull(),
    scope: varchar("scope", { length: 80 }).notNull().default(""),
    score: integer("score").notNull(),
    total: integer("total").notNull(),
    points: integer("points").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("qr_user_idx").on(t.userId), index("qr_time_idx").on(t.createdAt)],
);
