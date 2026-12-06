import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { app } from "./app";
import { env } from "./config/env";
import { auth, db } from "./firebase";
import { resetPracticeRateLimits } from "./services/practice-rate-limit";
import { setPracticeModelForTests } from "./services/practice.service";

const emulatorTest = process.env.RUN_FIRESTORE_INTEGRATION === "true";
const projectId = process.env.FIREBASE_PROJECT_ID ?? "demo-lixilearn";
const authEmulatorHost =
  process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "127.0.0.1:9099";
const firestoreEmulatorHost =
  process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080";

interface EmulatorUser {
  uid: string;
  idToken: string;
}

async function createEmulatorUser(): Promise<EmulatorUser> {
  const response = await fetch(
    `http://${authEmulatorHost}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: `${randomUUID()}@example.test`,
        password: "LocalTestPassword123!",
        returnSecureToken: true,
      }),
    },
  );
  const payload: unknown = await response.json();
  if (
    !response.ok ||
    typeof payload !== "object" ||
    payload === null ||
    !("localId" in payload) ||
    typeof payload.localId !== "string" ||
    !("idToken" in payload) ||
    typeof payload.idToken !== "string"
  ) {
    throw new Error(`Could not create an Auth Emulator user (${response.status})`);
  }
  return { uid: payload.localId, idToken: payload.idToken };
}

function documentUrl(path: string): string {
  return `http://${firestoreEmulatorHost}/v1/projects/${projectId}/databases/(default)/documents/${path}`;
}

function makePassage(wordCount: number): string {
  return Array.from({ length: wordCount }, (_, index) => `word${index}`).join(" ");
}

describe.skipIf(!emulatorTest)("Practice generation and history (Emulator)", () => {
  const createdQuestionIds: string[] = [];
  const createdPassageIds: string[] = [];
  const curatedQuestionId = `curated-hist-${randomUUID()}`;
  let userA: EmulatorUser;
  let userB: EmulatorUser;
  let originalGeminiApiKey: string | undefined;

  beforeAll(async () => {
    originalGeminiApiKey = env.geminiApiKey;
    env.geminiApiKey = undefined;
    [userA, userB] = await Promise.all([
      createEmulatorUser(),
      createEmulatorUser(),
    ]);
    await db.collection("questions").doc(curatedQuestionId).set({
      id: curatedQuestionId,
      lessonId: "present_simple",
      skill: "grammar",
      gameType: "multiple_choice",
      topic: "grammar_present_simple",
      level: 1,
      prompt: "She ___ to work every day.",
      promptVi: "Cô ấy đi làm mỗi ngày.",
      options: ["walks", "walking"],
      answer: "walks",
      explanation: "Third-person singular present simple takes -s.",
      explanationVi: "Ngôi thứ ba số ít hiện tại đơn thêm -s.",
      sentenceVi: "Cô ấy đi bộ đi làm mỗi ngày.",
      reviewed: true,
    });
  });

  afterEach(() => {
    setPracticeModelForTests(null);
    resetPracticeRateLimits();
  });

  afterAll(async () => {
    env.geminiApiKey = originalGeminiApiKey;
    await Promise.all([
      ...createdQuestionIds.map((id) =>
        db.collection("generatedQuestions").doc(id).delete(),
      ),
      ...createdPassageIds.map((id) =>
        db.collection("generatedPassages").doc(id).delete(),
      ),
      db.collection("questions").doc(curatedQuestionId).delete(),
      ...(userA
        ? [
            db.recursiveDelete(db.collection("users").doc(userA.uid)),
            auth.deleteUser(userA.uid),
          ]
        : []),
      ...(userB
        ? [
            db.recursiveDelete(db.collection("users").doc(userB.uid)),
            auth.deleteUser(userB.uid),
          ]
        : []),
    ]);
  });

  it("filters bad AI questions, retries once, persists valid ones with stable id, and supports attempts/history/rules", async () => {
    const passageText = makePassage(90);
    let callCount = 0;
    setPracticeModelForTests(async () => {
      callCount += 1;
      if (callCount === 1) {
        return {
          passages: [{ text: passageText }],
          questions: [
            {
              gameType: "multiple_choice",
              prompt: "Broken answer not in options.",
              promptVi: "Câu lỗi đáp án.",
              options: ["go", "goes"],
              answer: "went",
              explanation: "Bad",
              explanationVi: "Lỗi",
              sentenceVi: "Lỗi",
            },
            {
              gameType: "multiple_choice",
              prompt: "What does the passage describe?",
              promptVi: "Đoạn văn mô tả điều gì?",
              options: ["daily routine", "ocean travel"],
              answer: "daily routine",
              explanation: "The passage mentions daily routine.",
              explanationVi: "Đoạn văn nhắc đến thói quen hằng ngày.",
              sentenceVi: "Đoạn văn nói về thói quen hằng ngày.",
              passage: 0,
            },
          ],
        };
      }
      return {
        questions: [
          {
            gameType: "fill_blank",
            prompt: "He ___ coffee every morning.",
            promptVi: "Anh ấy uống cà phê mỗi sáng.",
            options: ["drinks", "drinking"],
            answer: "drinks",
            explanation: "Habit in present simple.",
            explanationVi: "Thói quen ở thì hiện tại đơn.",
            sentenceVi: "Anh ấy uống cà phê mỗi sáng.",
          },
        ],
      };
    });

    const generateResponse = await request(app)
      .post("/api/practice/generate")
      .set("Authorization", `Bearer ${userA.idToken}`)
      .send({
        source: "topic",
        lessonId: "present_simple",
        count: 2,
        gameTypes: ["fill_blank", "reading"],
      });

    expect(generateResponse.status).toBe(200);
    expect(callCount).toBe(2);
    expect(generateResponse.body.generatedBy).toBe("ai");
    expect(generateResponse.body.passages).toHaveLength(1);
    expect(generateResponse.body.questions).toHaveLength(2);

    const readingQuestion = generateResponse.body.questions[0];
    const fillQuestion = generateResponse.body.questions[1];
    const passage = generateResponse.body.passages[0];
    createdPassageIds.push(passage.id);
    createdQuestionIds.push(readingQuestion.id, fillQuestion.id);

    expect(readingQuestion.passageId).toBe(passage.id);
    expect(fillQuestion.source).toBe("ai");

    // Gọi lại với cùng nội dung phải sinh cùng id ổn định
    callCount = 0;
    const secondGenerate = await request(app)
      .post("/api/practice/generate")
      .set("Authorization", `Bearer ${userA.idToken}`)
      .send({
        source: "topic",
        lessonId: "present_simple",
        count: 1,
        gameTypes: ["reading"],
      });
    expect(secondGenerate.status).toBe(200);
    expect(secondGenerate.body.questions[0].id).toBe(readingQuestion.id);

    // Firestore rules vẫn chặn client ghi và chặn đọc trực tiếp generatedQuestions/generatedPassages
    const clientReadGenerated = await fetch(
      documentUrl(`generatedQuestions/${readingQuestion.id}`),
      { headers: { Authorization: `Bearer ${userA.idToken}` } },
    );
    expect(clientReadGenerated.status).toBe(403);
    const clientReadPassage = await fetch(
      documentUrl(`generatedPassages/${passage.id}`),
      { headers: { Authorization: `Bearer ${userA.idToken}` } },
    );
    expect(clientReadPassage.status).toBe(403);

    // Ghi attempts cho userA (curated + AI + flashcard) và userB (để kiểm tra cách ly)
    const curatedAttempt = await request(app)
      .post("/api/attempts")
      .set("Authorization", `Bearer ${userA.idToken}`)
      .send({
        skill: "grammar",
        gameType: "multiple_choice",
        itemType: "question",
        itemId: curatedQuestionId,
        correct: false,
        responseTimeMs: 1200,
        tzOffsetMinutes: -420,
      });
    expect(curatedAttempt.status).toBe(201);

    const aiAttempt = await request(app)
      .post("/api/attempts")
      .set("Authorization", `Bearer ${userA.idToken}`)
      .send({
        skill: "grammar",
        gameType: "fill_blank",
        itemType: "question",
        itemId: fillQuestion.id,
        correct: true,
        responseTimeMs: 900,
        tzOffsetMinutes: -420,
      });
    expect(aiAttempt.status).toBe(201);

    const flashcardAttempt = await request(app)
      .post("/api/review/submit")
      .set("Authorization", `Bearer ${userA.idToken}`)
      .send({
        wordId: "abandon_verb",
        quality: 4,
        responseTimeMs: 800,
        tzOffsetMinutes: -420,
      });
    expect(flashcardAttempt.status).toBe(201);

    const userBAttempt = await request(app)
      .post("/api/review/submit")
      .set("Authorization", `Bearer ${userB.idToken}`)
      .send({
        wordId: "ability_noun",
        quality: 1,
        responseTimeMs: 700,
        tzOffsetMinutes: -420,
      });
    expect(userBAttempt.status).toBe(201);

    // Kiểm tra phân trang GET /api/history và cách ly uid
    const page1 = await request(app)
      .get("/api/history?limit=2")
      .set("Authorization", `Bearer ${userA.idToken}`);
    expect(page1.status).toBe(200);
    expect(page1.body.items).toHaveLength(2);
    expect(page1.body.nextCursor).toBeTruthy();
    expect(page1.body.summary).toMatchObject({
      attemptCount: 3,
      correctCount: 2,
    });
    expect(page1.body.items[0]).toMatchObject({
      gameType: "flashcard",
      wordId: "abandon_verb",
    });
    expect(page1.body.items[1]).toMatchObject({
      itemId: fillQuestion.id,
      itemSource: "ai",
      prompt: "He ___ coffee every morning.",
      promptVi: "Anh ấy uống cà phê mỗi sáng.",
    });

    const page2 = await request(app)
      .get(`/api/history?limit=2&cursor=${page1.body.nextCursor}`)
      .set("Authorization", `Bearer ${userA.idToken}`);
    expect(page2.status).toBe(200);
    expect(page2.body.items).toHaveLength(1);
    expect(page2.body.nextCursor).toBeNull();
    expect(page2.body.items[0]).toMatchObject({
      itemId: curatedQuestionId,
      itemSource: "curated",
      promptVi: "Cô ấy đi làm mỗi ngày.",
    });

    const userBHistory = await request(app)
      .get("/api/history?limit=10")
      .set("Authorization", `Bearer ${userB.idToken}`);
    expect(userBHistory.status).toBe(200);
    expect(userBHistory.body.items).toHaveLength(1);
    expect(userBHistory.body.items[0].wordId).toBe("ability_noun");
  }, 20_000);

  it("falls back to curated questions without 500 when Gemini is unconfigured, errors, or yields no valid questions", async () => {
    // 1. Thiếu GEMINI_API_KEY
    const missingKey = await request(app)
      .post("/api/practice/generate")
      .set("Authorization", `Bearer ${userB.idToken}`)
      .send({
        source: "topic",
        lessonId: "present_simple",
        count: 3,
        gameTypes: ["multiple_choice"],
      });
    expect(missingKey.status).toBe(200);
    expect(missingKey.body.generatedBy).toBe("fallback");
    expect(missingKey.body.questions.length).toBeGreaterThan(0);

    // 2. Gemini lỗi / timeout
    setPracticeModelForTests(async () => {
      throw new Error("Upstream timeout");
    });
    const upstreamError = await request(app)
      .post("/api/practice/generate")
      .set("Authorization", `Bearer ${userB.idToken}`)
      .send({
        source: "topic",
        lessonId: "present_simple",
        count: 2,
        gameTypes: ["multiple_choice"],
      });
    expect(upstreamError.status).toBe(200);
    expect(upstreamError.body.generatedBy).toBe("fallback");

    // 3. Tất cả câu trả về đều sai kiểm tra
    setPracticeModelForTests(async () => ({
      questions: [
        {
          gameType: "multiple_choice",
          prompt: "The answer is go.",
          promptVi: "Đáp án là go.",
          options: ["go", "goes"],
          answer: "go",
          explanation: "Leak",
          explanationVi: "Lộ đáp án",
          sentenceVi: "Lộ đáp án",
        },
      ],
    }));
    const allRejected = await request(app)
      .post("/api/practice/generate")
      .set("Authorization", `Bearer ${userB.idToken}`)
      .send({
        source: "topic",
        lessonId: "present_simple",
        count: 2,
        gameTypes: ["multiple_choice"],
      });
    expect(allRejected.status).toBe(200);
    expect(allRejected.body.generatedBy).toBe("fallback");
  }, 15_000);

  it("accepts and rejects mocked responses for each supported non-reading game type", async () => {
    const cases = [
      {
        gameType: "multiple_choice",
        question: {
          gameType: "multiple_choice",
          prompt: "She ___ to work every day.",
          options: ["go", "goes", "going", "went"],
          answer: "goes",
          explanation: "Third-person singular takes -es.",
          explanationVi: "Ngôi thứ ba số ít dùng động từ thêm -es.",
        },
      },
      {
        gameType: "fill_blank",
        question: {
          gameType: "fill_blank",
          prompt: "He ___ coffee every morning.",
          options: ["drinks", "drink", "drinking", "drank"],
          answer: "drinks",
          explanation: "Habits use the simple present.",
          explanationVi: "Thói quen dùng thì hiện tại đơn.",
        },
      },
      {
        gameType: "arrange_sentence",
        question: {
          gameType: "arrange_sentence",
          prompt: "Arrange the words into a correct sentence.",
          options: ["She", "works", "here", "every", "day."],
          answer: "She works here every day.",
          explanation: "Use subject, verb, and time phrase order.",
          explanationVi: "Câu theo thứ tự chủ ngữ, động từ và cụm thời gian.",
        },
      },
    ] as const;

    for (const testCase of cases) {
      setPracticeModelForTests(async () => [testCase.question]);
      const valid = await request(app)
        .post("/api/practice/generate")
        .set("Authorization", `Bearer ${userA.idToken}`)
        .send({
          source: "topic",
          lessonId: "present_simple",
          count: 1,
          gameTypes: [testCase.gameType],
        });
      expect(valid.status).toBe(200);
      expect(valid.body.generatedBy).toBe("ai");
      expect(valid.body.questions[0].gameType).toBe(testCase.gameType);
      createdQuestionIds.push(valid.body.questions[0].id);

      const invalidQuestion =
        testCase.gameType === "arrange_sentence"
          ? { ...testCase.question, answer: "They work elsewhere." }
          : { ...testCase.question, answer: "not-an-option" };
      setPracticeModelForTests(async () => ({ questions: [invalidQuestion] }));
      const invalid = await request(app)
        .post("/api/practice/generate")
        .set("Authorization", `Bearer ${userA.idToken}`)
        .send({
          source: "topic",
          lessonId: "present_simple",
          count: 1,
          gameTypes: [testCase.gameType],
        });
      expect(invalid.status).toBe(200);
      expect(invalid.body.generatedBy).toBe("fallback");
      expect(invalid.body.fallbackReason).toBe("no_valid_questions");
    }

    resetPracticeRateLimits();
    const levelTwoInput = {
      source: "topic",
      lessonId: "present_simple",
      level: 2,
      count: 1,
      gameTypes: ["multiple_choice"],
    };
    setPracticeModelForTests(async () => ({
      questions: [{
        gameType: "multiple_choice",
        prompt: "She ___ to work every day.",
        options: ["walks", "walk"],
        answer: "walks",
        explanation: "Third-person singular takes -s.",
        explanationVi: "Ngôi thứ ba số ít thêm -s.",
      }],
    }));
    const duplicate = await request(app)
      .post("/api/practice/generate")
      .set("Authorization", `Bearer ${userA.idToken}`)
      .send(levelTwoInput);
    expect(duplicate.body.generatedBy).toBe("fallback");
    expect(duplicate.body.questions).toEqual([]);

    setPracticeModelForTests(async () => ({
      questions: [{
        gameType: "multiple_choice",
        prompt: "By noon, the team ___ the revised proposal.",
        options: ["had completed", "has completing"],
        answer: "had completed",
        explanation: "Past perfect marks completion before another past time.",
        explanationVi: "Quá khứ hoàn thành diễn tả việc đã xong trước một mốc quá khứ.",
      }],
    }));
    const generatedLevelTwo = await request(app)
      .post("/api/practice/generate")
      .set("Authorization", `Bearer ${userA.idToken}`)
      .send(levelTwoInput);
    expect(generatedLevelTwo.body.generatedBy).toBe("ai");
    expect(generatedLevelTwo.body.questions[0].level).toBe(2);
    createdQuestionIds.push(generatedLevelTwo.body.questions[0].id);
    const savedLevelTwo = await db
      .collection("generatedQuestions")
      .doc(generatedLevelTwo.body.questions[0].id)
      .get();
    expect(savedLevelTwo.get("level")).toBe(2);
  }, 20_000);
});
