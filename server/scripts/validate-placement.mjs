import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../content/placement');
const levels = ['a1', 'a2', 'b1', 'b2', 'c1'];
const errors = []; const ids = new Set(); const prompts = new Set(); const averages = [];
for (const level of levels) {
  let file;
  try { file = JSON.parse(fs.readFileSync(path.join(root, `${level}.json`), 'utf8')); }
  catch { errors.push(`${level}: missing or invalid JSON`); continue; }
  const passages = new Map((file.passages ?? []).map((item) => [item.id, item]));
  const counts = { grammar: 0, vocab: 0, reading: 0 };
  if (file.level !== level || file.passages.length < 8) errors.push(`${level}: invalid level or fewer than 8 passages`);
  const lengths = file.passages.map((passage) => passage.text.trim().split(/\s+/).length);
  averages.push(lengths.reduce((a,b)=>a+b,0)/Math.max(lengths.length,1));
  for (const passage of file.passages) if (passage.level !== level || lengths[file.passages.indexOf(passage)] < 20) errors.push(`${passage.id}: invalid level or short passage`);
  for (const [index, question] of file.questions.entries()) {
    counts[question.skill] = (counts[question.skill] ?? 0) + 1;
    if (question.id !== `pb_${level}_${String(index+1).padStart(2,'0')}` || ids.has(question.id)) errors.push(`${question.id}: invalid or duplicate ID`);
    ids.add(question.id);
    const prompt = question.prompt.trim().toLowerCase();
    if (prompts.has(prompt)) errors.push(`${question.id}: duplicate prompt`);
    prompts.add(prompt);
    if (question.level !== level || question.options.length !== 4 || new Set(question.options).size !== 4 || !question.options.includes(question.answer) || !question.explanationVi?.trim() || !question.tags?.length || question.prompt.toLowerCase().includes(question.answer.toLowerCase())) errors.push(`${question.id}: invalid question shape or answer leak`);
    if ((question.skill === 'reading') !== Boolean(question.passageId) || (question.passageId && !passages.has(question.passageId))) errors.push(`${question.id}: invalid passage reference`);
  }
  if (file.questions.length < 30 || Object.values(counts).some((count) => count < 8)) errors.push(`${level}: insufficient question/skill coverage`);
  for (const passage of file.passages) if (file.questions.filter((q) => q.skill === 'reading' && q.passageId === passage.id).length !== 2) errors.push(`${passage.id}: needs exactly two questions`);
}
for (let i=1;i<averages.length;i++) if (averages[i] <= averages[i-1]) errors.push(`${levels[i]}: passages do not increase in length`);
if (errors.length) { console.error('Placement bank validation failed:'); errors.forEach((error)=>console.error(`- ${error}`)); process.exitCode=1; }
else console.log(`Placement bank valid: 5 levels, ${ids.size} questions, ${levels.length*8} passages.`);
