import { getFirebaseAuth } from "@/services/firebase";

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
  options?: string[];
  answer: string;
  explanation: string;
  wordId?: string;
  reviewed: boolean;
}

export interface PlayableQuestion extends Question {
  gameType: "multiple_choice" | "fill_blank";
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
    options: [
      "study",
      "studies",
      "is study",
      "studying",
    ],
    answer: "studies",
    explanation: "Use the third-person singular form in the present simple.",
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

const getErrorMessage = (body: unknown, status: number): string => {
  if (
    typeof body === "object" &&
    body !== null &&
    "message" in body &&
    typeof body.message === "string"
  ) {
    return body.message;
  }
  if (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
  ) {
    return body.error;
  }
  return `API request failed (${status})`;
};

const request = async <T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> => {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("Bạn cần đăng nhập để sử dụng dữ liệu học tập.");
  }

  const token = await currentUser.getIdToken();
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: options.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(options.body === undefined
      ? {}
      : { body: JSON.stringify(options.body) }),
  });

  const responseText = await response.text();
  let responseBody: unknown;
  if (responseText) {
    try {
      responseBody = JSON.parse(responseText);
    } catch {
      throw new Error("Server trả về dữ liệu JSON không hợp lệ.");
    }
  }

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
