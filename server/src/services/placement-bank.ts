import fs from "node:fs";
import path from "node:path";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "../firebase";
import { placementLevels, type PlacementLevel } from "./placement-schema";

export type PlacementBankQuestion = {
  id: string; level: PlacementLevel; skill: "grammar" | "vocab" | "reading"; tags: string[];
  prompt: string; options: string[]; answer: string; explanationVi: string; passageId?: string | null;
  passage?: string;
};
export type PlacementBankFile = { level: PlacementLevel; passages: Array<{ id: string; level: PlacementLevel; text: string }>; questions: PlacementBankQuestion[] };

export function loadPlacementBank(directory = path.resolve(process.cwd(), "content/placement")): PlacementBankFile[] {
  return placementLevels.map((level) => {
    const content = JSON.parse(fs.readFileSync(path.join(directory, `${level}.json`), "utf8")) as PlacementBankFile;
    return content;
  });
}

export async function seedPlacementBank(): Promise<number> {
  const bank = loadPlacementBank();
  const batch = db.batch();
  let count = 0;
  for (const file of bank) {
    const passages = new Map(file.passages.map((passage) => [passage.id, passage.text]));
    for (const question of file.questions) {
      const reference = db.collection("placementBank").doc(question.id);
      batch.set(reference, {
        ...question,
        ...(question.passageId ? { passage: passages.get(question.passageId) } : {}),
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true });
      count += 1;
    }
  }
  await batch.commit();
  return count;
}

export function validatePlacementBank(files = loadPlacementBank()): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const prompts = new Set<string>();
  for (const level of placementLevels) {
    const file = files.find((candidate) => candidate.level === level);
    if (!file) { errors.push(`${level}: missing file`); continue; }
    const passages = new Map(file.passages.map((passage) => [passage.id, passage]));
    const counts = { grammar: 0, vocab: 0, reading: 0 };
    if (file.passages.length < 8) errors.push(`${level}: fewer than 8 passages`);
    for (const passage of file.passages) {
      if (passage.level !== level || passage.text.trim().split(/\s+/).length < 20) errors.push(`${passage.id}: invalid level or short passage`);
    }
    if (level !== "a1") {
      const prior = files.find((candidate) => placementLevels.indexOf(candidate.level) === placementLevels.indexOf(level) - 1);
      const average = (items: PlacementBankFile) => items.passages.reduce((sum, item) => sum + item.text.split(/\s+/).length, 0) / Math.max(items.passages.length, 1);
      if (prior && average(file) <= average(prior)) errors.push(`${level}: passages do not increase in length`);
    }
    for (const question of file.questions) {
      counts[question.skill] += 1;
      if (question.id !== `pb_${level}_${String(file.questions.indexOf(question)+1).padStart(2,"0")}`) errors.push(`${question.id}: invalid stable ID`);
      if (ids.has(question.id)) errors.push(`${question.id}: duplicate ID`); ids.add(question.id);
      const normalized = question.prompt.trim().toLowerCase();
      if (prompts.has(normalized)) errors.push(`${question.id}: duplicate prompt`); prompts.add(normalized);
      if (question.level !== level || question.options.length !== 4 || new Set(question.options).size !== 4 || !question.options.includes(question.answer) || !question.explanationVi.trim() || !question.tags.length || question.prompt.toLowerCase().includes(question.answer.toLowerCase())) errors.push(`${question.id}: invalid question shape or answer leak`);
      if ((question.skill === "reading") !== Boolean(question.passageId) || (question.passageId && !passages.has(question.passageId))) errors.push(`${question.id}: invalid passage reference`);
    }
    if (file.questions.length < 30 || Object.values(counts).some((count) => count < 8)) errors.push(`${level}: insufficient question/skill coverage`);
    for (const passage of file.passages) if (file.questions.filter((q) => q.skill === "reading" && q.passageId === passage.id).length !== 2) errors.push(`${passage.id}: needs exactly two questions`);
  }
  return errors;
}

export function selectPlacementQuestions(
  files: PlacementBankFile[],
  preferredTag: string,
  seenIds: ReadonlySet<string>,
  random: () => number = Math.random,
): PlacementBankQuestion[] {
  const selected: PlacementBankQuestion[] = [];
  const tagCounts = new Map<string, number>();
  const choose = (candidates: PlacementBankQuestion[]): PlacementBankQuestion => {
    const unseen = candidates.filter((question) => !seenIds.has(question.id));
    const pool = unseen.length ? unseen : candidates;
    const ranked = pool.map((question) => ({ question, weight: (question.tags.includes(preferredTag) ? 3 : 1) * Math.max(random(), 0.001) }))
      .sort((left, right) => right.weight - left.weight);
    const diverse = ranked.find(({ question }) => question.tags.every((tag) => (tagCounts.get(tag) ?? 0) < 6));
    const result = (diverse ?? ranked[0]).question;
    for (const tag of result.tags) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    return result;
  };
  for (const level of placementLevels) {
    const questions = files.find((file) => file.level === level)!.questions;
    selected.push(choose(questions.filter((question) => question.skill === "grammar")));
    selected.push(choose(questions.filter((question) => question.skill === "vocab")));
    const passages = [...new Set(questions.filter((question) => question.skill === "reading").map((question) => question.passageId!))];
    const candidates = passages.map((passageId) => questions.filter((question) => question.passageId === passageId));
    const unseenPairs = candidates.filter((pair) => pair.every((question) => !seenIds.has(question.id)));
    const pair = choose((unseenPairs.length ? unseenPairs : candidates).map((items) => ({
      ...items[0], id: items.map((item) => item.id).join("|"), tags: items[0].tags,
    })));
    selected.push(...questions.filter((question) => question.passageId === pair.passageId));
  }
  return selected.sort(() => random() - 0.5);
}
