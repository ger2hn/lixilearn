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
