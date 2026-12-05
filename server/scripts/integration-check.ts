import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import { deleteApp } from "firebase-admin/app";
import type { Auth } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";

type CheckStatus = "PASS" | "FAIL" | "SKIP";

interface CheckResult {
  name: string;
  status: CheckStatus;
  detail?: string;
}

interface RegisteredAccount {
  idToken: string;
  localId: string;
}

const checks: CheckResult[] = [];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assert(
  condition: unknown,
  message: string,
): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function check<T>(
  name: string,
  action: () => Promise<T> | T,
): Promise<T> {
  try {
    const result = await action();
    checks.push({ name, status: "PASS" });
    return result;
  } catch (error) {
    checks.push({ name, status: "FAIL", detail: errorMessage(error) });
    throw error;
  }
}

function skip(name: string, detail: string): void {
  checks.push({ name, status: "SKIP", detail });
}

function validateMode(realMode: boolean): void {
  const unexpectedArgs = process.argv.slice(2).filter((arg) => arg !== "--real");
  assert(unexpectedArgs.length === 0, "Chỉ hỗ trợ cờ --real.");

  const authEmulator = process.env.FIREBASE_AUTH_EMULATOR_HOST?.trim();
  const firestoreEmulator = process.env.FIRESTORE_EMULATOR_HOST?.trim();
  if (realMode) {
    assert(
      !authEmulator && !firestoreEmulator,
      "Không dùng --real khi biến Emulator đang được đặt.",
    );
    assert(
      Boolean(process.env.FIREBASE_PROJECT_ID?.trim()) &&
        Boolean(process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim()) &&
        Boolean(process.env.FIREBASE_WEB_API_KEY?.trim()),
      "Chế độ thật cần FIREBASE_PROJECT_ID, GOOGLE_APPLICATION_CREDENTIALS và FIREBASE_WEB_API_KEY.",
    );
    return;
  }

  assert(
    Boolean(authEmulator) && Boolean(firestoreEmulator),
    "Mặc định chỉ chạy với Emulator. Hãy đặt cả FIREBASE_AUTH_EMULATOR_HOST và FIRESTORE_EMULATOR_HOST; Firebase thật cần --real.",
  );
  assert(
    process.env.FIREBASE_PROJECT_ID === "demo-lixilearn",
    "Chế độ Emulator yêu cầu FIREBASE_PROJECT_ID=demo-lixilearn.",
  );
}

function getApiBaseUrl(): string {
  const configured =
    process.env.INTEGRATION_API_URL?.trim() ||
    `http://127.0.0.1:${process.env.PORT ?? "3000"}/api`;
  return configured.replace(/\/+$/, "");
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error("Server trả về JSON không hợp lệ.");
  }
}

async function requestJson(
  url: string,
  init?: RequestInit,
): Promise<unknown> {
  const response = await fetch(url, init);
  const payload = await readJson(response);
  if (!response.ok) {
    const detail =
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : `HTTP ${response.status}`;
    throw new Error(detail);
  }
  return payload;
}

async function apiRequest(
  apiBaseUrl: string,
  idToken: string,
  path: string,
  body?: Record<string, unknown>,
): Promise<unknown> {
  return requestJson(`${apiBaseUrl}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${idToken}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

async function registerTestAccount(realMode: boolean): Promise<RegisteredAccount> {
  const apiKey = realMode
    ? process.env.FIREBASE_WEB_API_KEY?.trim()
    : "fake-api-key";
  assert(apiKey, "Thiếu FIREBASE_WEB_API_KEY.");
  const signupUrl = realMode
    ? new URL(
        `/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`,
        "https://identitytoolkit.googleapis.com",
      )
    : new URL(
        `/identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`,
        `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`,
      );
  const payload = await requestJson(signupUrl.toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: `lixilearn-integration-${randomUUID()}@example.com`,
      password: randomBytes(24).toString("hex"),
      returnSecureToken: true,
    }),
  });
  assert(
    isRecord(payload) &&
      typeof payload.idToken === "string" &&
      typeof payload.localId === "string",
    "Firebase Auth không trả về ID token và UID.",
  );
  return { idToken: payload.idToken, localId: payload.localId };
}

async function countAttempts(
  firestore: Firestore,
  uid: string,
): Promise<number> {
  const snapshot = await firestore
    .collection("users")
    .doc(uid)
    .collection("attempts")
    .get();
  return snapshot.size;
}

async function submitAndCheckAttemptCount(
  firestore: Firestore,
  uid: string,
  apiBaseUrl: string,
  idToken: string,
  path: string,
  body: Record<string, unknown>,
): Promise<string> {
  const before = await countAttempts(firestore, uid);
  const result = await apiRequest(apiBaseUrl, idToken, path, body);
  assert(
    isRecord(result) && typeof result.attemptId === "string",
    `${path} không trả về attemptId.`,
  );
  const after = await countAttempts(firestore, uid);
  assert(
    after === before + 1,
    `${path} phải tạo đúng một attempt; trước=${before}, sau=${after}.`,
  );
  return result.attemptId;
}

async function readAttempt(
  firestore: Firestore,
  uid: string,
  attemptId: string,
): Promise<Record<string, unknown>> {
  const snapshot = await firestore
    .collection("users")
    .doc(uid)
    .collection("attempts")
    .doc(attemptId)
    .get();
  assert(snapshot.exists, `Không tìm thấy attempt ${attemptId}.`);
  return snapshot.data()!;
}

function assertHistory(
  attempt: Record<string, unknown>,
  expected: {
    isFirstSeen: boolean;
    deltaSeconds: "null" | "number";
    itemSeenBefore: number;
    itemCorrectBefore: number;
    userAttemptsBefore: number;
    userAccuracyBefore: number | null;
  },
): void {
  assert(
    attempt.isFirstSeen === expected.isFirstSeen,
    "isFirstSeen không khớp trạng thái trước lượt.",
  );
  assert(
    expected.deltaSeconds === "null"
      ? attempt.deltaSeconds === null
      : typeof attempt.deltaSeconds === "number" &&
          Number.isFinite(attempt.deltaSeconds),
    "deltaSeconds không khớp trạng thái trước lượt.",
  );
  assert(
    attempt.itemSeenBefore === expected.itemSeenBefore &&
      attempt.itemCorrectBefore === expected.itemCorrectBefore,
    "Lịch sử của mục có chứa lượt hiện tại hoặc không khớp.",
  );
  assert(
    attempt.userAttemptsBefore === expected.userAttemptsBefore,
    "userAttemptsBefore có chứa lượt hiện tại hoặc không khớp.",
  );
  const accuracy = attempt.userAccuracyBefore;
  assert(
    expected.userAccuracyBefore === null
      ? accuracy === null
      : typeof accuracy === "number" &&
          Math.abs(accuracy - expected.userAccuracyBefore) < 1e-9,
    "userAccuracyBefore có chứa lượt hiện tại hoặc không khớp.",
  );
}

async function deleteTestUser(
  auth: Auth,
  firestore: Firestore,
  uid: string,
): Promise<void> {
  const errors: string[] = [];
  try {
    const userRef = firestore.collection("users").doc(uid);
    for (const collectionName of ["attempts", "progress", "predictions"]) {
      const collectionRef = userRef.collection(collectionName);
      let snapshot = await collectionRef.get();
      while (!snapshot.empty) {
        const batch = firestore.batch();
        for (const document of snapshot.docs) {
          batch.delete(document.ref);
        }
        await batch.commit();
        snapshot = await collectionRef.get();
      }
    }
    await userRef.delete();
  } catch (error) {
    errors.push(`Firestore: ${errorMessage(error)}`);
  }
  try {
    await auth.deleteUser(uid);
  } catch (error) {
    if (!isRecord(error) || error.code !== "auth/user-not-found") {
      errors.push(`Auth: ${errorMessage(error)}`);
    }
  }
  if (errors.length > 0) {
    throw new Error(errors.join("; "));
  }
}

async function mlModelIsReady(): Promise<boolean> {
  const baseUrl = process.env.ML_SERVICE_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    return false;
  }
  try {
    const response = await fetch(`${baseUrl}/health`, {
      signal: AbortSignal.timeout(1_500),
    });
    if (!response.ok) {
      return false;
    }
    const payload: unknown = await readJson(response);
    return isRecord(payload) && payload.modelLoaded === true;
  } catch {
    return false;
  }
}

async function waitForPredictions(
  firestore: Firestore,
  uid: string,
  expectedCount: number,
): Promise<void> {
  const predictionsRef = firestore
    .collection("users")
    .doc(uid)
    .collection("predictions");
  const deadline = Date.now() + 5_000;
  while (Date.now() < deadline) {
    if ((await predictionsRef.get()).size >= expectedCount) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Không thấy đủ predictions được ghi sau /recommend.");
}

function printResults(): void {
  console.log("\nKết quả kiểm tra tích hợp");
  console.log("STATUS | CHECK | DETAILS");
  for (const result of checks) {
    console.log(
      `${result.status} | ${result.name}${result.detail ? ` | ${result.detail}` : ""}`,
    );
  }
}

async function main(): Promise<void> {
  const realMode = process.argv.includes("--real");
  let firebaseAuth: Auth | undefined;
  let firestore: Firestore | undefined;
  let uid: string | undefined;
  try {
    await check("Chặn chạy nhầm môi trường Firebase", () =>
      validateMode(realMode),
    );
    const firebase = await import("../src/firebase.js");
    firebaseAuth = firebase.auth;
    firestore = firebase.db;
    const activeFirestore = firebase.db;

    const apiBaseUrl = getApiBaseUrl();
    await check("Server /health sẵn sàng", async () => {
      const healthUrl = new URL("/health", apiBaseUrl).toString();
      const health = await requestJson(healthUrl);
      assert(isRecord(health) && health.status === "ok", "Health check thất bại.");
    });

    const account = await check(
      "Đăng ký tài khoản Firebase thử",
      () => registerTestAccount(realMode),
    );
    const testUid = account.localId;
    uid = testUid;

    await check("Tạo hồ sơ qua GET /me", async () => {
      const profile = await apiRequest(
        apiBaseUrl,
        account.idToken,
        "/me",
      );
      assert(
        isRecord(profile) && profile.uid === testUid,
        "Hồ sơ trả về sai UID.",
      );
    });

    const attempts: string[] = [];
    const tzOffsetMinutes = new Date().getTimezoneOffset();
    const flashcards = [
      { wordId: "integration_flashcard_a", quality: 4 },
      { wordId: "integration_flashcard_b", quality: 5 },
      { wordId: "integration_flashcard_a", quality: 1 },
    ];
    for (let index = 0; index < flashcards.length; index += 1) {
      const flashcard = flashcards[index];
      const attemptId = await check(
        `Flashcard ${index + 1}: đúng một attempt`,
        () =>
          submitAndCheckAttemptCount(
            activeFirestore,
            testUid,
            apiBaseUrl,
            account.idToken,
            "/review/submit",
            {
              ...flashcard,
              responseTimeMs: 450 + index,
              tzOffsetMinutes,
            },
          ),
      );
      attempts.push(attemptId);
    }

    const gameAttemptId = await check(
      "Game từ vựng: đúng một attempt",
      () =>
        submitAndCheckAttemptCount(
          activeFirestore,
          testUid,
          apiBaseUrl,
          account.idToken,
          "/attempts",
          {
            skill: "vocabulary",
            gameType: "multiple_choice",
            itemType: "word",
            itemId: "integration_game_word",
            correct: true,
            responseTimeMs: 500,
            tzOffsetMinutes,
          },
        ),
    );
    attempts.push(gameAttemptId);

    const grammarQuestion = await check(
      "Tìm câu hỏi ngữ pháp đã seed",
      async () => {
        const lessons = await apiRequest(
          apiBaseUrl,
          account.idToken,
          "/lessons?skill=grammar",
        );
        assert(Array.isArray(lessons), "GET /lessons không trả danh sách.");
        for (const lessonValue of lessons) {
          if (!isRecord(lessonValue) || typeof lessonValue.id !== "string") {
            continue;
          }
          const questions = await apiRequest(
            apiBaseUrl,
            account.idToken,
            `/questions?lessonId=${encodeURIComponent(lessonValue.id)}`,
          );
          if (!Array.isArray(questions)) {
            continue;
          }
          const question = questions.find(
            (value) =>
              isRecord(value) &&
              value.skill === "grammar" &&
              value.gameType === "multiple_choice" &&
              typeof value.id === "string" &&
              typeof value.topic === "string" &&
              (typeof value.level === "string" ||
                typeof value.level === "number"),
          );
          if (
            isRecord(question) &&
            typeof question.id === "string" &&
            typeof question.topic === "string" &&
            (typeof question.level === "string" ||
              typeof question.level === "number")
          ) {
            return {
              id: question.id,
              topic: question.topic,
              level: question.level,
            };
          }
        }
        throw new Error("Không tìm thấy câu multiple_choice; hãy chạy npm run seed.");
      },
    );

    const progressRef = activeFirestore
      .collection("users")
      .doc(uid)
      .collection("progress");
    const progressBeforeGrammar = await progressRef.get();
    const grammarAttemptId = await check(
      "Game ngữ pháp: đúng một attempt",
      () =>
        submitAndCheckAttemptCount(
          activeFirestore,
          testUid,
          apiBaseUrl,
          account.idToken,
          "/attempts",
          {
            skill: "grammar",
            gameType: "multiple_choice",
            itemType: "question",
            itemId: grammarQuestion.id,
            correct: true,
            responseTimeMs: 600,
            tzOffsetMinutes,
            topic: grammarQuestion.topic,
            level: grammarQuestion.level,
          },
        ),
    );
    attempts.push(grammarAttemptId);

    await check("Đúng một attempt mỗi lượt, tổng cộng năm", async () => {
      assert(
        new Set(attempts).size === 5 &&
          (await countAttempts(activeFirestore, testUid)) === 5,
        "Số attempt không bằng năm hoặc attemptId bị trùng.",
      );
    });

    await check("Các trường trước lượt không chứa lượt hiện tại", async () => {
      const [first, second, repeat, wordGame, grammarGame] = await Promise.all(
        attempts.map((attemptId) =>
          readAttempt(activeFirestore, testUid, attemptId),
        ),
      );
      assertHistory(first, {
        isFirstSeen: true,
        deltaSeconds: "null",
        itemSeenBefore: 0,
        itemCorrectBefore: 0,
        userAttemptsBefore: 0,
        userAccuracyBefore: null,
      });
      assertHistory(second, {
        isFirstSeen: true,
        deltaSeconds: "null",
        itemSeenBefore: 0,
        itemCorrectBefore: 0,
        userAttemptsBefore: 1,
        userAccuracyBefore: 1,
      });
      assertHistory(repeat, {
        isFirstSeen: false,
        deltaSeconds: "number",
        itemSeenBefore: 1,
        itemCorrectBefore: 1,
        userAttemptsBefore: 2,
        userAccuracyBefore: 1,
      });
      assertHistory(wordGame, {
        isFirstSeen: true,
        deltaSeconds: "null",
        itemSeenBefore: 0,
        itemCorrectBefore: 0,
        userAttemptsBefore: 3,
        userAccuracyBefore: 2 / 3,
      });
      assertHistory(grammarGame, {
        isFirstSeen: true,
        deltaSeconds: "null",
        itemSeenBefore: 0,
        itemCorrectBefore: 0,
        userAttemptsBefore: 4,
        userAccuracyBefore: 3 / 4,
      });
    });

    await check("Progress từ vựng cập nhật, câu hỏi không tạo progress", async () => {
      const before = new Map(
        progressBeforeGrammar.docs.map((document) => [
          document.id,
          JSON.stringify(document.data()),
        ]),
      );
      const after = await progressRef.get();
      assert(after.size === 3, "Phải có đúng ba progress từ vựng.");
      for (const document of after.docs) {
        if (before.has(document.id)) {
          assert(
            JSON.stringify(document.data()) === before.get(document.id),
            "Lượt câu hỏi đã thay đổi progress từ vựng.",
          );
        }
      }
      assert(
        !after.docs.some((document) => document.id === grammarQuestion.id),
        "ID câu hỏi xuất hiện trong progress từ vựng.",
      );
      const counts = new Map(
        after.docs.map((document) => [
          document.id,
          [document.get("seenCount"), document.get("correctCount")],
        ]),
      );
      assert(
        JSON.stringify(counts.get("integration_flashcard_a")) ===
          JSON.stringify([2, 1]) &&
          JSON.stringify(counts.get("integration_flashcard_b")) ===
            JSON.stringify([1, 1]) &&
          JSON.stringify(counts.get("integration_game_word")) ===
            JSON.stringify([1, 1]),
        "seenCount/correctCount không khớp các lượt đã gửi.",
      );
    });

    await check("/recommend: ML thật hoặc SRS fallback null", async () => {
      const dueSnapshot = await progressRef.get();
      const pastDue = new Date(Date.now() - 60_000);
      const batch = activeFirestore.batch();
      for (const document of dueSnapshot.docs) {
        batch.update(document.ref, { dueAt: pastDue });
      }
      await batch.commit();

      const modelReady = await mlModelIsReady();
      const recommendations = await apiRequest(
        apiBaseUrl,
        account.idToken,
        "/recommend",
      );
      assert(
        Array.isArray(recommendations) && recommendations.length === 3,
        "/recommend không trả đủ ba mục đến hạn.",
      );
      const validItems = recommendations.every(
        (value) =>
          isRecord(value) &&
          typeof value.itemId === "string" &&
          (value.probability === null ||
            (typeof value.probability === "number" &&
              Number.isFinite(value.probability))),
      );
      assert(validItems, "/recommend trả sai cấu trúc itemId/probability.");
      if (modelReady) {
        assert(
          recommendations.every(
            (value) =>
              isRecord(value) && typeof value.probability === "number",
          ),
          "ML đang sẵn sàng nhưng /recommend không trả probability dạng số.",
        );
        await waitForPredictions(
          activeFirestore,
          testUid,
          recommendations.length,
        );
      } else {
        assert(
          recommendations.every(
            (value) => isRecord(value) && value.probability === null,
          ),
          "ML không sẵn sàng nhưng /recommend không dùng SRS fallback null.",
        );
      }
    });

    if (process.env.GEMINI_API_KEY?.trim()) {
      skip(
        "/chat khi thiếu key",
        "GEMINI_API_KEY đang có; bỏ qua để tránh gọi dịch vụ tính phí.",
      );
    } else {
      await check("/chat khi thiếu key trả thông báo thân thiện", async () => {
        const chat = await apiRequest(
          apiBaseUrl,
          account.idToken,
          "/chat",
          { message: "Kiểm tra tích hợp." },
        );
        assert(
          isRecord(chat) &&
            typeof chat.reply === "string" &&
            chat.reply.toLowerCase().includes("not configured"),
          "/chat không trả thông báo thiếu key như mong đợi.",
        );
      });
    }
  } catch (error) {
    if (!checks.some((result) => result.status === "FAIL")) {
      checks.push({
        name: "Chạy kiểm tra tích hợp",
        status: "FAIL",
        detail: errorMessage(error),
      });
    }
  } finally {
    if (uid && firebaseAuth && firestore) {
      try {
        await deleteTestUser(firebaseAuth, firestore, uid);
        checks.push({ name: "Dọn tài khoản và dữ liệu thử", status: "PASS" });
      } catch (error) {
        checks.push({
          name: "Dọn tài khoản và dữ liệu thử",
          status: "FAIL",
          detail: errorMessage(error),
        });
      }
    }
    if (firebaseAuth) {
      try {
        await deleteApp(firebaseAuth.app);
      } catch (error) {
        checks.push({
          name: "Đóng kết nối Firebase Admin",
          status: "FAIL",
          detail: errorMessage(error),
        });
      }
    }
    printResults();
    if (checks.some((result) => result.status === "FAIL")) {
      process.exitCode = 1;
    }
  }
}

void main();
