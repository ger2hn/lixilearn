import { signOut } from "firebase/auth";
import { getFirebaseAuth } from "@/services/firebase";
import { strings } from "@/constants/strings";

export type Skill = "vocabulary" | "grammar";
export type GameType =
  | "multiple_choice"
  | "fill_blank"
  | "flashcard"
  | "arrange_sentence";

export interface UserProfile {
  displayName: string;
  role: "user" | "admin";
  consentData: boolean;
  consentAt: string | null;
  createdAt: string | null;
}

export interface WordProgress {
  wordId: string;
  ease: number;
  intervalDays: number;
  repetitions: number;
  dueAt: string | null;
  lastReviewedAt: string | null;
  seenCount: number;
  correctCount: number;
  bookmarked: boolean;
  status: string;
}

export interface Recommendation {
  itemId: string;
  probability: number | null;
}

export interface Lesson {
  id: string;
  skill: Skill;
  topic: string;
  level: string | number;
  title?: string;
}

export interface Question {
  id: string;
  lessonId: string;
  skill: Skill;
  gameType: GameType;
  topic: string;
  level: string | number;
  prompt: string;
  promptVi?: string;
  options?: string[];
  answer: string;
  explanation: string;
  explanationVi?: string;
  sentenceVi?: string;
  wordId?: string;
  reviewed: boolean;
}

export interface PlayableQuestion extends Question {
  gameType: "multiple_choice" | "fill_blank" | "arrange_sentence";
  itemType: "word" | "question";
  itemId: string;
}

export interface SubmitReviewInput {
  wordId: string;
  quality: 1 | 3 | 4 | 5;
  responseTimeMs: number;
  tzOffsetMinutes: number;
}

export interface SubmitAttemptInput {
  skill: Skill;
  gameType: Exclude<GameType, "flashcard">;
  itemType: "word" | "question";
  itemId: string;
  correct: boolean;
  responseTimeMs: number;
  tzOffsetMinutes: number;
  topic?: string;
  level?: string | number;
}

interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT";
  body?: unknown;
}

const API_REQUEST_TIMEOUT_MS = 15_000;
const SESSION_EXPIRED_MESSAGE =
  strings.errors.sessionExpired;

const apiBaseUrl = (
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000/api"
).replace(/\/+$/, "");

export const isMockMode =
  __DEV__ && process.env.EXPO_PUBLIC_USE_MOCK === "true";

const mockProfile: UserProfile = {
  displayName: "Người học",
  role: "user",
  consentData: false,
  consentAt: null,
  createdAt: new Date().toISOString(),
};

const mockProgress: WordProgress[] = [
  {
    wordId: "abandon_verb",
    ease: 2.5,
    intervalDays: 1,
    repetitions: 0,
    dueAt: new Date(Date.now() - 60_000).toISOString(),
    lastReviewedAt: null,
    seenCount: 0,
    correctCount: 0,
    bookmarked: false,
    status: "Unknown",
  },
];

const mockLessons: Lesson[] = [
  {
    id: "mock-grammar-present-simple",
    skill: "grammar",
    topic: "tenses",
    level: 1,
    title: "Present simple",
  },
];

const mockQuestions: Question[] = [
  {
    id: "mock-grammar-present-simple-question",
    lessonId: "mock-grammar-present-simple",
    skill: "grammar",
    gameType: "multiple_choice",
    topic: "tenses",
    level: 1,
    prompt: "She ___ English every day.",
    promptVi: "Chọn dạng đúng của động từ để hoàn thành câu hiện tại đơn.",
    sentenceVi: "Cô ấy ___ tiếng Anh mỗi ngày.",
    options: [
      "study",
      "studies",
      "is study",
      "studying",
    ],
    answer: "studies",
    explanation: "Use the third-person singular form in the present simple.",
    explanationVi: "Ở thì hiện tại đơn, động từ thêm -s với chủ ngữ ngôi thứ ba số ít như “she”.",
    reviewed: true,
  },
  {
    id: "mock-grammar-present-simple-arrange",
    lessonId: "mock-grammar-present-simple",
    skill: "grammar",
    gameType: "arrange_sentence",
    topic: "tenses",
    level: 1,
    prompt: "Arrange these words into a correct sentence.",
    promptVi: "Sắp xếp các từ sau thành câu đúng ở thì hiện tại đơn.",
    options: ["every day.", "She", "English", "studies"],
    answer: "She studies English every day.",
    explanation: "Use the third-person singular form in the present simple.",
    explanationVi: "Ở thì hiện tại đơn, động từ thêm -s với chủ ngữ ngôi thứ ba số ít.",
    reviewed: true,
  },
];

const getMockProfile = (): UserProfile => ({ ...mockProfile });

const getMockDueReviews = (limit: number): WordProgress[] =>
  mockProgress
    .filter(
      (progress) =>
        !progress.dueAt || progress.dueAt <= new Date().toISOString(),
    )
    .slice(0, limit)
    .map((progress) => ({ ...progress }));

const updateMockProgress = (wordId: string, quality: number): void => {
  let progress = mockProgress.find((item) => item.wordId === wordId);
  if (!progress) {
    progress = {
      wordId,
      ease: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueAt: null,
      lastReviewedAt: null,
      seenCount: 0,
      correctCount: 0,
      bookmarked: false,
      status: "learning",
    };
    mockProgress.push(progress);
  }

  const previousEase = progress.ease;
  const previousInterval = progress.intervalDays;
  const previousRepetitions = progress.repetitions;
  const qualityDistance = 5 - quality;
  progress.ease = Math.max(
    1.3,
    previousEase +
      (0.1 - qualityDistance * (0.08 + qualityDistance * 0.02)),
  );
  if (quality < 3) {
    progress.repetitions = 0;
    progress.intervalDays = 1;
  } else {
    progress.repetitions += 1;
    progress.intervalDays =
      previousRepetitions === 0
        ? 1
        : previousRepetitions === 1
          ? 6
          : Math.round(previousInterval * previousEase);
  }
  progress.seenCount += 1;
  progress.correctCount += quality >= 3 ? 1 : 0;
  progress.dueAt = new Date(
    Date.now() + progress.intervalDays * 24 * 60 * 60 * 1000,
  ).toISOString();
  progress.lastReviewedAt = new Date().toISOString();
};

const getErrorMessage = (_body: unknown, status: number): string => {
  if (status === 401) {
    return SESSION_EXPIRED_MESSAGE;
  }
  switch (status) {
    case 400:
    case 422:
      return strings.errors.apiBadRequest;
    case 403:
      return strings.errors.apiForbidden;
    case 404:
      return strings.errors.apiNotFound;
    case 409:
      return strings.errors.apiConflict;
    case 429:
      return strings.errors.apiRateLimited;
    default:
      return status >= 500
        ? strings.errors.apiServerFailure
        : strings.errors.apiGenericFailure;
  }
};

const fetchWithTimeout = async (
  url: string,
  init: RequestInit,
): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    API_REQUEST_TIMEOUT_MS,
  );
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(strings.errors.apiTimeout);
    }
    if (error instanceof TypeError) {
      throw new Error(strings.errors.apiNetwork);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

const getResponseBody = async (response: Response): Promise<unknown> => {
  const responseText = await response.text();
  if (!responseText) {
    return undefined;
  }
  try {
    return JSON.parse(responseText);
  } catch {
    throw new Error(strings.errors.apiMalformed);
  }
};

const endSession = async (): Promise<void> => {
  try {
    await signOut(getFirebaseAuth());
  } catch {
    // Giữ thông báo phiên hết hạn làm lỗi chính cho giao diện.
  }
};

const request = async <T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> => {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error(strings.errors.loginRequired);
  }

  const init: RequestInit = {
    method: options.method ?? "GET",
    headers: {
      Authorization: `Bearer ${await currentUser.getIdToken()}`,
      ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(options.body === undefined
      ? {}
      : { body: JSON.stringify(options.body) }),
  };

  let response = await fetchWithTimeout(`${apiBaseUrl}${path}`, init);
  if (response.status === 401) {
    let freshToken: string;
    try {
      freshToken = await currentUser.getIdToken(true);
    } catch (error) {
      const errorCode =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        typeof error.code === "string"
          ? error.code
          : undefined;
      if (errorCode === "auth/network-request-failed") {
        throw new Error(
          strings.errors.tokenRefreshNetwork,
        );
      }
      await endSession();
      throw new Error(SESSION_EXPIRED_MESSAGE);
    }
    init.headers = {
      ...(init.headers as Record<string, string>),
      Authorization: `Bearer ${freshToken}`,
    };
    response = await fetchWithTimeout(`${apiBaseUrl}${path}`, init);
    if (response.status === 401) {
      await endSession();
      throw new Error(SESSION_EXPIRED_MESSAGE);
    }
  }

  const responseBody = await getResponseBody(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(responseBody, response.status));
  }

  return responseBody as T;
};

export const api = {
  getMe: async (): Promise<UserProfile> =>
    isMockMode ? getMockProfile() : request<UserProfile>("/me"),

  updateMe: async (
    input: Pick<UserProfile, "displayName" | "consentData">,
  ): Promise<UserProfile> => {
    if (isMockMode) {
      Object.assign(mockProfile, input);
      if (input.consentData && !mockProfile.consentAt) {
        mockProfile.consentAt = new Date().toISOString();
      }
      return getMockProfile();
    }
    return request<UserProfile>("/me", { method: "PUT", body: input });
  },

  getReviewDue: async (limit = 20): Promise<WordProgress[]> =>
    isMockMode
      ? getMockDueReviews(limit)
      : request<WordProgress[]>(`/review/due?limit=${limit}`),

  getRecommendations: async (): Promise<Recommendation[]> =>
    isMockMode
      ? getMockDueReviews(20).map((progress) => ({
          itemId: progress.wordId,
          probability: null,
        }))
      : request<Recommendation[]>("/recommend"),

  submitReview: async (input: SubmitReviewInput): Promise<void> => {
    if (isMockMode) {
      updateMockProgress(input.wordId, input.quality);
      return;
    }
    await request<unknown>("/review/submit", {
      method: "POST",
      body: input,
    });
  },

  getWordProgress: async (): Promise<WordProgress[]> =>
    isMockMode
      ? mockProgress.map((progress) => ({ ...progress }))
      : request<WordProgress[]>("/words/progress"),

  updateWordBookmark: async (
    wordId: string,
    bookmarked: boolean,
  ): Promise<void> => {
    if (isMockMode) {
      const progress = mockProgress.find((item) => item.wordId === wordId);
      if (progress) {
        progress.bookmarked = bookmarked;
      } else {
        mockProgress.push({
          wordId,
          ease: 2.5,
          intervalDays: 0,
          repetitions: 0,
          dueAt: null,
          lastReviewedAt: null,
          seenCount: 0,
          correctCount: 0,
          bookmarked,
          status: "Unknown",
        });
      }
      return;
    }
    await request<unknown>(`/words/${encodeURIComponent(wordId)}/bookmark`, {
      method: "PUT",
      body: { bookmarked },
    });
  },

  getLessons: async (filters: {
    skill?: Skill;
    topic?: string;
    level?: string | number;
  } = {}): Promise<Lesson[]> => {
    if (isMockMode) {
      return mockLessons.filter(
        (lesson) =>
          (!filters.skill || lesson.skill === filters.skill) &&
          (!filters.topic || lesson.topic === filters.topic) &&
          (filters.level === undefined || lesson.level === filters.level),
      );
    }
    const query = new URLSearchParams();
    if (filters.skill) query.set("skill", filters.skill);
    if (filters.topic) query.set("topic", filters.topic);
    if (filters.level !== undefined) query.set("level", String(filters.level));
    const queryString = query.toString();
    const suffix = queryString ? `?${queryString}` : "";
    return request<Lesson[]>(`/lessons${suffix}`);
  },

  getQuestions: async (lessonId: string): Promise<Question[]> => {
    if (isMockMode) {
      return mockQuestions.filter((question) => question.lessonId === lessonId);
    }
    return request<Question[]>(
      `/questions?lessonId=${encodeURIComponent(lessonId)}`,
    );
  },

  submitAttempt: async (input: SubmitAttemptInput): Promise<void> => {
    if (isMockMode) {
      if (input.itemType === "word") {
        updateMockProgress(input.itemId, input.correct ? 4 : 1);
      }
      return;
    }
    await request<unknown>("/attempts", { method: "POST", body: input });
  },

  sendChat: async (message: string): Promise<{ reply: string }> => {
    if (isMockMode) {
      return {
        reply:
          "Chế độ mock đang bật. Hãy kết nối server để sử dụng Lixi AI.",
      };
    }
    return request<{ reply: string }>("/chat", {
      method: "POST",
      body: { message },
    });
  },
};
