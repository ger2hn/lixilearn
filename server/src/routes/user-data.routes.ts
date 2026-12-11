import { Router } from "express";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { z } from "zod";
import { db } from "../firebase";
import { requireAuth } from "../middleware/auth.middleware";

export const userDataRouter = Router();
userDataRouter.use(requireAuth);

userDataRouter.get("/bookmarks/grammar", async (req, res, next) => {
  try {
    const snap = await db.collection("users").doc(req.authUser!.uid).collection("grammarBookmarks").get();
    res.json(snap.docs.map((doc) => ({ kind: doc.get("kind"), id: doc.get("itemId") })));
  } catch (error) { next(error); }
});
userDataRouter.put("/bookmarks/grammar/:kind/:id", async (req, res, next) => {
  const params = z.object({ kind: z.enum(["tense", "sentence"]), id: z.string().min(1).max(120).regex(/^[a-z0-9_-]+$/) }).safeParse(req.params);
  const body = z.object({ saved: z.boolean() }).strict().safeParse(req.body);
  if (!params.success || !body.success) { res.status(400).json({ error: "Invalid bookmark" }); return; }
  try {
    const ref = db.collection("users").doc(req.authUser!.uid).collection("grammarBookmarks").doc(`${params.data.kind}_${params.data.id}`);
    if (body.data.saved) await ref.set({ kind: params.data.kind, itemId: params.data.id, updatedAt: FieldValue.serverTimestamp() });
    else await ref.delete();
    res.json({ saved: body.data.saved });
  } catch (error) { next(error); }
});

userDataRouter.post("/reports/question", async (req, res, next) => {
  const parsed = z.object({ questionId: z.string().min(1).max(160).regex(/^[a-zA-Z0-9_-]+$/), source: z.enum(["ai", "curated"]), reason: z.string().trim().max(500).optional() }).strict().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid report" }); return; }
  try {
    await db.collection("users").doc(req.authUser!.uid).collection("reports").doc(parsed.data.questionId).set({ ...parsed.data, createdAt: FieldValue.serverTimestamp() }, { merge: true });
    res.status(201).json({ reported: true });
  } catch (error) { next(error); }
});
userDataRouter.get("/reports/questions", async (req, res, next) => {
  try {
    const snap = await db.collection("users").doc(req.authUser!.uid).collection("reports").get();
    res.json(snap.docs.map((doc) => doc.id));
  } catch (error) { next(error); }
});

const reminderSchema = z.object({ reminders: z.array(z.object({ id: z.string().min(1).max(80), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), active: z.boolean(), days: z.object({ monday: z.boolean(), tuesday: z.boolean(), wednesday: z.boolean(), thursday: z.boolean(), friday: z.boolean(), saturday: z.boolean(), sunday: z.boolean() }).strict(), category: z.string().max(80) }).strict()).max(20) }).strict();
const timezoneSchema = z.coerce.number().int().min(-840).max(840);
const localDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
});
const studyStreakBodySchema = z.object({ localDate: localDateSchema, tzOffsetMinutes: timezoneSchema }).strict();
const isoDate = (date: Date): string => date.toISOString().slice(0, 10);
const localDateAt = (date: Date, tzOffsetMinutes: number): string => isoDate(new Date(date.getTime() - tzOffsetMinutes * 60_000));
const dayBefore = (date: string): string => isoDate(new Date(Date.parse(`${date}T00:00:00.000Z`) - 86_400_000));
const streakLength = (dates: Set<string>, start: string): number => {
  let count = 0;
  let date = start;
  while (dates.has(date)) { count += 1; date = dayBefore(date); }
  return count;
};
async function readStudyStreak(uid: string, tzOffsetMinutes: number, now = new Date()) {
  const today = localDateAt(now, tzOffsetMinutes);
  const ref = db.collection("users").doc(uid).collection("settings").doc("studyStreak");
  const doc = await ref.get();
  const completedDates = (doc.get("completedDates") ?? []) as string[];
  const dates = new Set(completedDates);
  const weekday = new Date(`${today}T00:00:00.000Z`).getUTCDay();
  const weekStart = isoDate(new Date(Date.parse(`${today}T00:00:00.000Z`) - weekday * 86_400_000));
  const labels = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  const week = labels.map((label, index) => {
    const date = isoDate(new Date(Date.parse(`${weekStart}T00:00:00.000Z`) + index * 86_400_000));
    return { date, label, done: dates.has(date) };
  });
  const completedToday = dates.has(today);
  return {
    today,
    completedToday,
    currentStreak: streakLength(dates, completedToday ? today : dayBefore(today)),
    longestStreak: Number(doc.get("longestStreak") ?? 0),
    week,
    completedDates: completedDates.slice(-60),
  };
}
userDataRouter.get("/study-streak", async (req, res, next) => {
  const parsed = timezoneSchema.safeParse(req.query.tzOffsetMinutes);
  if (!parsed.success) { res.status(400).json({ error: "Invalid timezone offset" }); return; }
  try { res.json(await readStudyStreak(req.authUser!.uid, parsed.data)); }
  catch (error) { next(error); }
});
userDataRouter.post("/study-streak/complete", async (req, res, next) => {
  const parsed = studyStreakBodySchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid study date" }); return; }
  const now = new Date();
  const today = localDateAt(now, parsed.data.tzOffsetMinutes);
  const dateDelta = Math.round((Date.parse(`${parsed.data.localDate}T00:00:00.000Z`) - Date.parse(`${today}T00:00:00.000Z`)) / 86_400_000);
  if (dateDelta !== 0) { res.status(400).json({ error: "Study date must be today" }); return; }
  try {
    const ref = db.collection("users").doc(req.authUser!.uid).collection("settings").doc("studyStreak");
    await db.runTransaction(async (transaction) => {
      const doc = await transaction.get(ref);
      const dates = [...new Set([...(doc.get("completedDates") as string[] | undefined ?? []), today])].sort().slice(-60);
      const dateSet = new Set(dates);
      const longestStreak = Math.max(Number(doc.get("longestStreak") ?? 0), streakLength(dateSet, today));
      transaction.set(ref, { completedDates: dates, longestStreak, updatedAt: FieldValue.serverTimestamp() });
    });
    res.json(await readStudyStreak(req.authUser!.uid, parsed.data.tzOffsetMinutes, now));
  } catch (error) { next(error); }
});
userDataRouter.get("/settings/reminders", async (req, res, next) => {
  try { const doc = await db.collection("users").doc(req.authUser!.uid).collection("settings").doc("reminders").get(); res.json(doc.exists ? { reminders: doc.get("reminders") ?? [] } : { reminders: [] }); }
  catch (error) { next(error); }
});
userDataRouter.put("/settings/reminders", async (req, res, next) => {
  const parsed = reminderSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid reminder settings" }); return; }
  try { await db.collection("users").doc(req.authUser!.uid).collection("settings").doc("reminders").set({ reminders: parsed.data.reminders, updatedAt: FieldValue.serverTimestamp() }); res.json(parsed.data); }
  catch (error) { next(error); }
});

userDataRouter.get("/practice/progress/questions", async (req, res, next) => {
  try { const doc = await db.collection("users").doc(req.authUser!.uid).collection("settings").doc("grammarPractice").get(); res.json({ completedIds: doc.get("completedIds") ?? [] }); }
  catch (error) { next(error); }
});
userDataRouter.put("/practice/progress/questions", async (req, res, next) => {
  const parsed = z.object({ completedIds: z.array(z.string().min(1).max(160)).max(5000) }).strict().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid practice progress" }); return; }
  try { const ref = db.collection("users").doc(req.authUser!.uid).collection("settings").doc("grammarPractice"); await ref.set({ completedIds: FieldValue.arrayUnion(...parsed.data.completedIds), updatedAt: FieldValue.serverTimestamp() }, { merge: true }); const doc = await ref.get(); res.json({ completedIds: doc.get("completedIds") ?? [] }); }
  catch (error) { next(error); }
});

const chatMessageSchema = z.object({ id: z.string().min(1).max(160).regex(/^[a-zA-Z0-9_-]+$/).optional(), role: z.enum(["user", "assistant"]), text: z.string().min(1).max(4000), roadmapDraft: z.unknown().optional(), createdAt: z.string().datetime().optional() }).strict();
userDataRouter.get("/chat/history", async (req, res, next) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 50));
  try {
    const collection = db.collection("users").doc(req.authUser!.uid).collection("chats").doc("default").collection("messages");
    let query = collection.orderBy("createdAt", "desc").limit(limit + 1);
    if (typeof req.query.cursor === "string") { const cursor = await collection.doc(req.query.cursor).get(); if (cursor.exists) query = query.startAfter(cursor); }
    const snap = await query.get(); const docs = snap.docs.slice(0, limit); res.json({ messages: docs.reverse().map((doc) => ({ id: doc.id, ...doc.data(), createdAt: (doc.get("createdAt") as Timestamp)?.toDate?.().toISOString() ?? new Date().toISOString() })), nextCursor: snap.docs.length > limit ? docs[docs.length - 1]?.id ?? null : null });
  } catch (error) { next(error); }
});
userDataRouter.post("/chat/history/import", async (req, res, next) => {
  const parsed = z.object({ messages: z.array(chatMessageSchema).max(200) }).strict().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid chat history" }); return; }
  try {
    const collection = db.collection("users").doc(req.authUser!.uid).collection("chats").doc("default").collection("messages");
    const batch = db.batch();
    parsed.data.messages.forEach((message) => { const ref = message.id ? collection.doc(message.id) : collection.doc(); const { createdAt, id: _id, ...data } = message; batch.set(ref, { ...data, createdAt: createdAt ? Timestamp.fromDate(new Date(createdAt)) : FieldValue.serverTimestamp() }, { merge: true }); });
    await batch.commit(); res.status(201).json({ imported: parsed.data.messages.length });
  } catch (error) { next(error); }
});
userDataRouter.delete("/chat/history", async (req, res, next) => {
  try { const collection = db.collection("users").doc(req.authUser!.uid).collection("chats").doc("default").collection("messages"); let snap = await collection.limit(400).get(); while (!snap.empty) { const batch = db.batch(); snap.docs.forEach((doc) => batch.delete(doc.ref)); await batch.commit(); snap = await collection.limit(400).get(); } res.status(204).end(); }
  catch (error) { next(error); }
});
