import { signOut } from "firebase/auth";
import { getFirebaseAuth } from "@/services/firebase";
import { strings } from "@/constants/strings";
import { getPlacementStartErrorMessage } from "@/services/onboarding";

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
  onboarding?: OnboardingProfile;
}

export type LearningPurpose = "daily" | "workplace" | "study_abroad" | "exam" | "travel" | "other";
export type LearningLevel = "a1" | "a2" | "b1" | "b2" | "c1";
export interface OnboardingProfile {
  completed: boolean;
  purpose: LearningPurpose;
  purposeNote?: string | null;
  targetLevel: Exclude<LearningLevel, "a1">;
  dailyMinutes?: number | null;
  placementStatus: "none" | "skipped" | "done";
  currentLevel?: LearningLevel | null;
  completedAt?: string | null;
}
export interface OnboardingInput {
  completed: boolean;
  purpose: LearningPurpose;
  purposeNote?: string;
  targetLevel: Exclude<LearningLevel, "a1">;
  dailyMinutes?: number;
  placementStatus: OnboardingProfile["placementStatus"];
  currentLevel?: LearningLevel;
}

export interface PlacementQuestion {
  questionId: string;
  level: LearningLevel;
  skill: "grammar" | "vocab" | "reading";
  tags: string[];
  prompt: string;
  options: string[];
  passageId?: string;
  passage?: string;
}
export interface PlacementReviewItem {
  questionId: string;
  choice: string;
  correctAnswer: string;
  correct: boolean;
  explanationVi: string;
}
export interface PlacementResult {
  scores: Record<LearningLevel, { correct: number; total: number; passed: boolean }>;
  currentLevel: LearningLevel;
  review: PlacementReviewItem[];
}
export interface PlacementStartResponse {
  placementId: string;
  questions: PlacementQuestion[];
}
export interface PlacementHistoryItem {
  id: string;
  createdAt: string | null;
  currentLevel: LearningLevel | null;
  scores: PlacementResult["scores"] | null;
  status: "in_progress" | "done";
}
export interface PlacementDetail extends PlacementHistoryItem {
  completedAt: string | null;
  questions: Array<PlacementQuestion & { userAnswer?: string; correctAnswer?: string; correct?: boolean; explanationVi?: string }>;
}

export interface VocabularyTopicRef {
  id: string;
  name: string;
  level?: 1 | 2 | 3 | 4;
}
export interface RoadmapStep {
  id: string;
  order: number;
  title: string;
  description?: string;
  kind: "vocab_topic" | "grammar_lesson" | "practice" | "custom";
  ref?: string;
  level?: 1 | 2 | 3 | 4;
  done?: boolean;
  doneAt?: string;
}
export interface RoadmapDraft {
  title: string;
  goal: { purpose: LearningPurpose; targetLevel: Exclude<LearningLevel, "a1"> };
  currentLevel: LearningLevel;
  source: "placement" | "chat" | "manual";
  steps: RoadmapStep[];
}
export interface RoadmapGenerateInput {
  source: RoadmapDraft["source"];
  currentLevel?: LearningLevel;
  targetLevel: Exclude<LearningLevel, "a1">;
  purpose: LearningPurpose;
  vocabTopics: VocabularyTopicRef[];
  userNote?: string;
}
export interface RoadmapDraftResponse {
  draft: RoadmapDraft;
  generatedBy: "ai" | "template";
}
export interface Roadmap extends RoadmapDraft {
  id: string;
  status: "active" | "archived";
  createdAt: string;
  updatedAt: string;
}

export type ChatRoadmapInput = Omit<RoadmapGenerateInput, "source">;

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
  passageId?: string;
  source?: "ai" | "curated";
  reviewed?: boolean;
}

export interface PlayableQuestion extends Question {
  gameType: "multiple_choice" | "fill_blank" | "arrange_sentence";
  itemType: "word" | "question";
  itemId: string;
  passageText?: string;
}

export type PracticeGenerateSource = "saved" | "weak" | "mixed" | "topic";
export type PracticeGenerateGameType =
  | "multiple_choice"
  | "fill_blank"
  | "arrange_sentence"
  | "reading";

export interface SavedGrammarItem {
  kind: "tense" | "sentence";
  id: string;
}

export interface GeneratePracticeInput {
  source: PracticeGenerateSource;
  savedItems?: SavedGrammarItem[];
  lessonId?: string;
  level?: 1 | 2 | 3 | 4;
  count: number;
  gameTypes: PracticeGenerateGameType[];
}

export interface PracticeLevelProgress {
  topicId: string;
  levelsCompleted: number[];
  bestScorePerLevel: Record<number, number>;
  nextLevelAvailable: number | null;
}

export interface GeneratedPassage {
  id: string;
  text: string;
  lessonId: string;
  wordCount: number;
}

export interface GeneratePracticeResponse {
  practiceSetId?: string;
  generatedBy: "ai" | "fallback";
  fallbackReason?: "ai_unavailable" | "no_valid_questions";
  lessonIds: string[];
  passages: GeneratedPassage[];
  questions: Question[];
}

export interface AttemptHistoryItem {
  attemptId: string;
  itemType: string;
  itemId: string;
  gameType: string;
  skill: string;
  topic: string | null;
  correct: boolean;
  responseTimeMs: number;
  createdAt: string;
  itemSource?: "curated" | "ai";
  wordId?: string;
  prompt?: string;
  promptVi?: string;
}

export interface AttemptHistorySummary {
  attemptCount: number;
  correctCount: number;
  correctRate: number;
  byDay: Array<{
    date: string;
    attemptCount: number;
    correctCount: number;
  }>;
}

export interface AttemptHistoryResponse {
  items: AttemptHistoryItem[];
  summary: AttemptHistorySummary;
  nextCursor: string | null;
}

export type SessionSource = "vocab" | "grammar" | "ai";
export type SessionMode = "practice" | "ai";
export type SessionGameType = "multiple_choice" | "fill_blank" | "arrange_sentence";

export interface SessionQuestionSnapshot {
  questionId?: string;
  wordId?: string;
  itemType: "word" | "question";
  gameType: SessionGameType;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  explanationVi?: string;
  passage?: string;
  userAnswer: string;
  correct: boolean;
}

export interface QuestionSessionSummary {
  id: string;
  source: SessionSource;
  mode: SessionMode;
  gameTypes: SessionGameType[];
  topic?: string;
  lessonId?: string;
  level?: string | number;
  title: string;
  createdAt: string;
  completedAt: string;
  updatedAt: string;
  attemptCount: number;
  correctCount: number;
  total: number;
}

export interface QuestionSession extends QuestionSessionSummary {
  questions: SessionQuestionSnapshot[];
}

export interface CreateSessionInput {
  sessionId?: string;
  source: SessionSource;
  mode: SessionMode;
  gameTypes: SessionGameType[];
  topic?: string;
  lessonId?: string;
  level?: string | number;
  title: string;
  questions: SessionQuestionSnapshot[];
}

export interface UpdateSessionResultInput {
  answers: Array<{ itemId: string; userAnswer: string; correct: boolean }>;
}

export interface QuestionSessionListResponse {
  items: QuestionSessionSummary[];
  nextCursor: string | null;
}

export interface SubmitReviewInput {
  wordId: string;
  quality: 1 | 3 | 4 | 5;
  responseTimeMs: number;
  tzOffsetMinutes: number;
}

export interface StudyStreak {
  today: string;
  completedToday: boolean;
  currentStreak: number;
  longestStreak: number;
  week: Array<{ date: string; label: string; done: boolean }>;
  completedDates: string[];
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
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  timeoutMs?: number;
}

const API_REQUEST_TIMEOUT_MS = 15_000;
const GENERATE_PRACTICE_TIMEOUT_MS = 45_000;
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

let mockPlacement: { id: string; questions: Array<PlacementQuestion & { answer: string; explanationVi: string }> } | null = null;
const mockPlacementHistory: Array<{ id: string; questions: Array<PlacementQuestion & { answer: string; explanationVi: string }>; result?: PlacementResult; answers?: Map<string, string>; createdAt: string; completedAt?: string }> = [];
const mockRoadmaps: Roadmap[] = [];
const mockGrammarBookmarks = new Set<string>();
const mockReports = new Set<string>();
const mockGrammarCompleted = new Set<string>();
const mockReminderSettings = new Map<string, Array<{ id: string; time: string; active: boolean; days: Record<string, boolean>; category: string }>>();
const mockStudyStreaks = new Map<string, StudyStreak>();
const mockChatMessages: Array<{ id: string; role: "user" | "assistant"; text: string; createdAt: string; roadmapDraft?: RoadmapDraftResponse }> = [];
const mockPracticeSets = new Map<string, GeneratePracticeResponse>();
let mockRoadmapCounter = 0;

const copyRoadmap = (roadmap: Roadmap): Roadmap => ({
  ...roadmap,
  goal: { ...roadmap.goal },
  steps: roadmap.steps.map((step) => ({ ...step })),
});

const mockPlacementQuestions = (): Array<PlacementQuestion & { answer: string; explanationVi: string }> => {
  const levels: LearningLevel[] = ["a1", "a2", "b1", "b2", "c1"];
  const examples: Record<LearningLevel, { grammar: string; vocab: string; passage: string; action: string; purpose: string }> = {
    a1: { grammar: "She ___ a student.", vocab: "A place to borrow books is a ___.", passage: "Mia visits the library after school. She borrows a book about animals and takes it home to read with her brother. They return it the next week.", action: "borrows an animal book", purpose: "read with her brother" },
    a2: { grammar: "We ___ the bus yesterday.", vocab: "A receipt shows what you ___.", passage: "On Saturday, Omar compared prices before buying a backpack. He kept the receipt in case he needed to return it. The shop was busy, so he paid quickly.", action: "compared prices", purpose: "choose a good value" },
    b1: { grammar: "If I ___ more time, I would join.", vocab: "A deadline is the latest time to ___.", passage: "Ravi tested two study schedules before his exam. He discovered that short, focused sessions helped him remember difficult ideas. He shared his notes with a classmate.", action: "tested two study schedules", purpose: "find a useful study routine" },
    b2: { grammar: "Had we checked, we ___ the error.", vocab: "A trade-off is a compromise between ___.", passage: "The project team compared several data sources rather than relying on one incomplete report. They discussed the likely costs and benefits before recommending a change to the delivery schedule.", action: "compared several data sources", purpose: "make a better-supported recommendation" },
    c1: { grammar: "Rarely ___ such a careful analysis.", vocab: "A caveat is a qualification that ___ a claim.", passage: "The panel published its findings alongside a note about the limits of the available evidence. Although its conclusion was persuasive, the authors acknowledged that alternative explanations remained possible and invited further scrutiny.", action: "published a note about evidence limits", purpose: "show that other explanations remain possible" },
  };
  return levels.flatMap((level) => {
    const item = examples[level];
    const passageId = `passage_${level}_01`;
    const make = (index: number, skill: PlacementQuestion["skill"], prompt: string, answer: string, passage = false) => ({
      questionId: `pb_${level}_${String(index).padStart(2, "0")}`, level, skill, tags: ["general"], prompt,
      options: [answer, "cancel the activity", "choose a different place", "wait for another person"], answer,
      explanationVi: `Đoạn văn cho biết nội dung này để ${item.purpose}.`,
      ...(passage ? { passageId, passage: item.passage } : {}),
    });
    return [
      make(1, "grammar", item.grammar, level === "a1" ? "is" : level === "a2" ? "took" : level === "b1" ? "had" : level === "b2" ? "would have detected" : "do we see"),
      make(2, "vocab", item.vocab, level === "a1" ? "library" : level === "a2" ? "paid" : level === "b1" ? "finish something" : level === "b2" ? "priorities" : "limits"),
      make(3, "reading", `According to the passage, what did the person do?`, item.action, true),
      make(4, "reading", "Why was this choice useful?", item.purpose, true),
    ];
  });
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

const mockReadingPassage: GeneratedPassage = {
  id: "mock-ai-passage-1",
  lessonId: "mock-grammar-present-simple",
  text: "Linh wakes up at six thirty every weekday and prepares a quick breakfast before walking to school. On the way, she listens to short English podcasts to practice pronunciation and review new words. Her classes start at half past seven and finish at noon. In the afternoon, Linh usually studies in the library for an hour because the room is quiet and bright. In the evening, she helps her parents cook dinner and reads one short story before going to sleep.",
  wordCount: 83,
};

const mockAiQuestions: Question[] = [
  {
    id: "gq_mock_reading_1",
    lessonId: "mock-grammar-present-simple",
    skill: "grammar",
    gameType: "multiple_choice",
    topic: "tenses",
    level: 1,
    prompt: "Where does Linh usually study in the afternoon?",
    promptVi: "Đọc đoạn văn và chọn đáp án đúng: Linh thường học ở đâu vào buổi chiều?",
    sentenceVi: "Linh thường học ở đâu vào buổi chiều?",
    options: ["In the library", "At a coffee shop", "At the train station", "In the park"],
    answer: "In the library",
    explanation: "The passage states she usually studies in the library for an hour.",
    explanationVi: "Đoạn văn nêu rõ vào buổi chiều Linh thường học ở thư viện một tiếng.",
    passageId: mockReadingPassage.id,
    source: "ai",
  },
  {
    id: "gq_mock_mc_1",
    lessonId: "mock-grammar-present-simple",
    skill: "grammar",
    gameType: "multiple_choice",
    topic: "tenses",
    level: 1,
    prompt: "My brother ___ to work by bus on Mondays.",
    promptVi: "Chọn đáp án đúng ở thì hiện tại đơn.",
    sentenceVi: "Anh trai tôi ___ đi làm bằng xe buýt vào các ngày thứ Hai.",
    options: ["go", "goes", "going", "to go"],
    answer: "goes",
    explanation: "Singular subject 'My brother' takes -es in present simple.",
    explanationVi: "Chủ ngữ số ít 'My brother' đi với động từ thêm -es ở thì hiện tại đơn.",
    source: "ai",
  },
  {
    id: "gq_mock_fill_1",
    lessonId: "mock-grammar-present-simple",
    skill: "grammar",
    gameType: "fill_blank",
    topic: "tenses",
    level: 1,
    prompt: "Water ___ at 100 degrees Celsius.",
    promptVi: "Điền dạng đúng của động từ vào chỗ trống.",
    sentenceVi: "Nước ___ ở 100 độ C.",
    options: ["boils", "boil", "boiling"],
    answer: "boils",
    explanation: "General truths use present simple; 'water' is uncountable singular.",
    explanationVi: "Sự thật hiển nhiên dùng hiện tại đơn; 'water' là danh từ không đếm được chia số ít.",
    source: "ai",
  },
  {
    id: "gq_mock_arrange_1",
    lessonId: "mock-grammar-present-simple",
    skill: "grammar",
    gameType: "arrange_sentence",
    topic: "tenses",
    level: 1,
    prompt: "Arrange the words into a correct sentence.",
    promptVi: "Sắp xếp các từ sau thành câu hoàn chỉnh.",
    sentenceVi: "Họ luôn uống trà vào buổi sáng.",
    options: ["tea", "They", "in the morning.", "always", "drink"],
    answer: "They always drink tea in the morning.",
    explanation: "Frequency adverb 'always' comes before the main verb 'drink'.",
    explanationVi: "Trạng từ tần suất 'always' đứng trước động từ thường 'drink'.",
    source: "ai",
  },
];

const mockHistoryItems: AttemptHistoryItem[] = [
  {
    attemptId: "mock-att-1",
    itemType: "word",
    itemId: "abandon_verb",
    wordId: "abandon_verb",
    gameType: "flashcard",
    skill: "vocabulary",
    topic: null,
    correct: true,
    responseTimeMs: 1400,
    createdAt: new Date(Date.now() - 3_600_000).toISOString(),
  },
  {
    attemptId: "mock-att-2",
    itemType: "question",
    itemId: "gq_mock_mc_1",
    gameType: "multiple_choice",
    skill: "grammar",
    topic: "tenses",
    correct: false,
    responseTimeMs: 2800,
    createdAt: new Date(Date.now() - 7_200_000).toISOString(),
    itemSource: "ai",
    prompt: "My brother ___ to work by bus on Mondays.",
    promptVi: "Chọn đáp án đúng ở thì hiện tại đơn.",
  },
  {
    attemptId: "mock-att-3",
    itemType: "question",
    itemId: "mock-grammar-present-simple-question",
    gameType: "multiple_choice",
    skill: "grammar",
    topic: "tenses",
    correct: true,
    responseTimeMs: 1900,
    createdAt: new Date(Date.now() - 90_000_000).toISOString(),
    itemSource: "curated",
    prompt: "She ___ English every day.",
    promptVi: "Chọn dạng đúng của động từ để hoàn thành câu hiện tại đơn.",
  },
];

const mockSessions: QuestionSession[] = [];
let mockSessionCounter = 0;

function copySession(session: QuestionSession): QuestionSession {
  return {
    ...session,
    gameTypes: [...session.gameTypes],
    questions: session.questions.map((question) => ({
      ...question,
      options: [...question.options],
    })),
  };
}

function toSessionSummary(session: QuestionSession): QuestionSessionSummary {
  const { questions: _questions, ...summary } = session;
  return { ...summary, gameTypes: [...summary.gameTypes] };
}

function buildMockSessions(
  limit: number,
  cursor?: string,
): QuestionSessionListResponse {
  const sorted = [...mockSessions].sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt),
  );
  const startIndex = cursor
    ? Math.max(0, sorted.findIndex((session) => session.id === cursor) + 1)
    : 0;
  const page = sorted.slice(startIndex, startIndex + limit);
  return {
    items: page.map(toSessionSummary),
    nextCursor:
      startIndex + limit < sorted.length && page.length > 0
        ? page[page.length - 1].id
        : null,
  };
}

const buildMockHistoryResponse = (
  limit: number,
  cursor?: string,
): AttemptHistoryResponse => {
  const startIndex = cursor
    ? Math.max(
        0,
        mockHistoryItems.findIndex((item) => item.attemptId === cursor) + 1,
      )
    : 0;
  const page = mockHistoryItems.slice(startIndex, startIndex + limit);
  const nextCursor =
    startIndex + limit < mockHistoryItems.length && page.length > 0
      ? page[page.length - 1].attemptId
      : null;

  const byDayMap = new Map<string, { attemptCount: number; correctCount: number }>();
  let correctCount = 0;
  for (const item of mockHistoryItems.slice(0, 50)) {
    correctCount += item.correct ? 1 : 0;
    const date = item.createdAt.slice(0, 10);
    const current = byDayMap.get(date) ?? { attemptCount: 0, correctCount: 0 };
    current.attemptCount += 1;
    current.correctCount += item.correct ? 1 : 0;
    byDayMap.set(date, current);
  }
  const attemptCount = Math.min(mockHistoryItems.length, 50);
  return {
    items: page,
    summary: {
      attemptCount,
      correctCount,
      correctRate: attemptCount === 0 ? 0 : correctCount / attemptCount,
      byDay: [...byDayMap.entries()].map(([date, counts]) => ({ date, ...counts })),
    },
    nextCursor,
  };
};

const getMockGeneratedPractice = (
  input: GeneratePracticeInput,
): GeneratePracticeResponse => {
  const requested = new Set(input.gameTypes);
  const filtered = mockAiQuestions
    .filter((question) => {
      if (question.passageId) return requested.has("reading");
      return requested.has(question.gameType as PracticeGenerateGameType);
    })
    .slice(0, input.count);
  const hasPassage = filtered.some((question) => question.passageId === mockReadingPassage.id);
  return {
    generatedBy: "ai",
    lessonIds: [input.lessonId ?? "mock-grammar-present-simple"],
    passages: hasPassage ? [mockReadingPassage] : [],
    questions: filtered.map((question) => ({
      ...question,
      level: input.level ?? question.level,
    })),
  };
};

function getMockPracticeProgress(): PracticeLevelProgress[] {
  const grouped = new Map<string, Map<number, number>>();
  for (const session of mockSessions) {
    const topicId = session.source === "vocab"
      ? "local_oxford_vocabulary"
      : session.lessonId ?? session.topic;
    const level = Number(session.level);
    if (!topicId || !Number.isInteger(level) || level < 1 || level > 4 || session.total < 1) continue;
    const byLevel = grouped.get(topicId) ?? new Map<number, number>();
    byLevel.set(level, Math.max(byLevel.get(level) ?? 0, session.correctCount / session.total));
    grouped.set(topicId, byLevel);
  }
  return [...grouped.entries()].map(([topicId, byLevel]) => {
    const levelsCompleted = [...byLevel.entries()]
      .filter(([, score]) => score >= 0.8)
      .map(([level]) => level)
      .sort((left, right) => left - right);
    let nextLevelAvailable: number | null = 1;
    while (nextLevelAvailable !== null && levelsCompleted.includes(nextLevelAvailable) && nextLevelAvailable < 4) {
      nextLevelAvailable += 1;
    }
    if (nextLevelAvailable === 4 && levelsCompleted.includes(4)) nextLevelAvailable = null;
    return {
      topicId,
      levelsCompleted,
      bestScorePerLevel: Object.fromEntries(byLevel),
      nextLevelAvailable,
    };
  });
}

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
  if (status === 401) {
    return SESSION_EXPIRED_MESSAGE;
  }
  const code = typeof body === "object" && body !== null && "code" in body && typeof body.code === "string" ? body.code : undefined;
  const placementError = getPlacementStartErrorMessage(code);
  if (placementError) return placementError;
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
      if (
        typeof body === "object" &&
        body !== null &&
        "code" in body &&
        body.code === "PRACTICE_RATE_LIMITED" &&
        "retryAfterSeconds" in body &&
        typeof body.retryAfterSeconds === "number"
      ) {
        return strings.review.aiRateLimited(body.retryAfterSeconds);
      }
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
  timeoutMs = API_REQUEST_TIMEOUT_MS,
): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    timeoutMs,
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

  let response = await fetchWithTimeout(`${apiBaseUrl}${path}`, init, options.timeoutMs);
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
    response = await fetchWithTimeout(`${apiBaseUrl}${path}`, init, options.timeoutMs);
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
  getGrammarBookmarks: async (): Promise<Array<{ kind: "tense" | "sentence"; id: string }>> => isMockMode ? [...mockGrammarBookmarks].map((entry) => { const [kind, ...parts] = entry.split(":"); return { kind: kind as "tense" | "sentence", id: parts.join(":") }; }) : request("/bookmarks/grammar"),
  setGrammarBookmark: async (kind: "tense" | "sentence", id: string, saved: boolean): Promise<void> => { if (isMockMode) { const key = `${kind}:${id}`; saved ? mockGrammarBookmarks.add(key) : mockGrammarBookmarks.delete(key); } else await request(`/bookmarks/grammar/${kind}/${encodeURIComponent(id)}`, { method: "PUT", body: { saved } }); },
  getReportedQuestions: async (): Promise<string[]> => isMockMode ? [...mockReports] : request("/reports/questions"),
  reportQuestion: async (questionId: string, source: "ai" | "curated" = "ai", reason?: string): Promise<void> => { if (isMockMode) mockReports.add(questionId); else await request("/reports/question", { method: "POST", body: { questionId, source, ...(reason ? { reason } : {}) } }); },
  getGrammarCompletedQuestionIds: async (): Promise<string[]> => isMockMode ? [...mockGrammarCompleted] : (await request<{ completedIds: string[] }>("/practice/progress/questions")).completedIds,
  saveGrammarCompletedQuestionIds: async (completedIds: string[]): Promise<string[]> => { if (isMockMode) { completedIds.forEach((id) => mockGrammarCompleted.add(id)); return [...mockGrammarCompleted]; } return (await request<{ completedIds: string[] }>("/practice/progress/questions", { method: "PUT", body: { completedIds } })).completedIds; },
  getReminderSettings: async (): Promise<{ reminders: Array<{ id: string; time: string; active: boolean; days: Record<string, boolean>; category: string }> }> => isMockMode ? { reminders: [...(mockReminderSettings.get(getFirebaseAuth().currentUser?.uid ?? "mock-user") ?? [])] } : request("/settings/reminders"),
  saveReminderSettings: async (reminders: Array<{ id: string; time: string; active: boolean; days: Record<string, boolean>; category: string }>): Promise<void> => { if (isMockMode) mockReminderSettings.set(getFirebaseAuth().currentUser?.uid ?? "mock-user", [...reminders]); else await request("/settings/reminders", { method: "PUT", body: { reminders } }); },
  getStudyStreak: async (tzOffsetMinutes: number): Promise<StudyStreak> => {
    if (!isMockMode) return request(`/study-streak?tzOffsetMinutes=${tzOffsetMinutes}`);
    const today = new Date(Date.now() - tzOffsetMinutes * 60_000).toISOString().slice(0, 10);
    const existing = mockStudyStreaks.get(getFirebaseAuth().currentUser?.uid ?? "mock-user");
    if (existing?.today === today) return existing;
    const startDay = new Date(`${today}T00:00:00.000Z`);
    const sunday = new Date(startDay.getTime() - startDay.getUTCDay() * 86_400_000);
    const labels = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    const completedDates = existing?.completedDates ?? [];
    const completedToday = completedDates.includes(today);
    const dates = new Set(completedDates);
    let currentStreak = 0;
    let date = completedToday ? today : new Date(startDay.getTime() - 86_400_000).toISOString().slice(0, 10);
    while (dates.has(date)) { currentStreak += 1; date = new Date(Date.parse(`${date}T00:00:00.000Z`) - 86_400_000).toISOString().slice(0, 10); }
    return { today, completedToday, currentStreak, longestStreak: existing?.longestStreak ?? 0, week: labels.map((label, index) => ({ date: new Date(sunday.getTime() + index * 86_400_000).toISOString().slice(0, 10), label, done: dates.has(new Date(sunday.getTime() + index * 86_400_000).toISOString().slice(0, 10)) })), completedDates };
  },
  completeStudyDay: async (localDate: string, tzOffsetMinutes: number): Promise<StudyStreak> => {
    if (!isMockMode) return request("/study-streak/complete", { method: "POST", body: { localDate, tzOffsetMinutes } });
    const uid = getFirebaseAuth().currentUser?.uid ?? "mock-user";
    const previous = await api.getStudyStreak(tzOffsetMinutes);
    if (previous.today !== localDate) throw new Error(strings.timer.streakFailed);
    const completedDates = [...new Set([...previous.completedDates, localDate])].sort().slice(-60);
    const dateSet = new Set(completedDates);
    let currentStreak = 0;
    let date = localDate;
    while (dateSet.has(date)) { currentStreak += 1; date = new Date(Date.parse(`${date}T00:00:00.000Z`) - 86_400_000).toISOString().slice(0, 10); }
    const result: StudyStreak = { ...previous, completedToday: true, currentStreak, longestStreak: Math.max(previous.longestStreak, currentStreak), completedDates, week: previous.week.map((day) => ({ ...day, done: day.date === localDate || day.done })) };
    mockStudyStreaks.set(uid, result);
    return result;
  },
  getServerChatHistory: async (): Promise<Array<{ id: string; role: "user" | "assistant"; text: string; createdAt: string; roadmapDraft?: RoadmapDraftResponse }>> => isMockMode ? [...mockChatMessages] : (await request<{ messages: Array<{ id: string; role: "user" | "assistant"; text: string; createdAt: string; roadmapDraft?: RoadmapDraftResponse }> }>("/chat/history?limit=50")).messages,
  importChatHistory: async (messages: Array<{ id?: string; role: "user" | "assistant"; text: string; createdAt: string; roadmapDraft?: RoadmapDraftResponse }>): Promise<void> => { if (isMockMode) { messages.forEach((message) => mockChatMessages.push({ ...message, id: message.id ?? `mock-chat-${mockChatMessages.length + 1}` })); } else await request("/chat/history/import", { method: "POST", body: { messages } }); },
  deleteChatHistory: async (): Promise<void> => { if (isMockMode) mockChatMessages.splice(0); else await request("/chat/history", { method: "DELETE" }); },
  getMe: async (): Promise<UserProfile> =>
    isMockMode ? getMockProfile() : request<UserProfile>("/me"),

  updateOnboarding: async (input: OnboardingInput): Promise<UserProfile> => {
    if (isMockMode) {
      mockProfile.onboarding = { ...input, completedAt: input.completed ? new Date().toISOString() : null };
      return getMockProfile();
    }
    return request<UserProfile>("/me/onboarding", { method: "PUT", body: input });
  },

  startPlacement: async (): Promise<PlacementStartResponse> => {
    if (isMockMode) {
      const questions = mockPlacementQuestions();
      mockPlacement = { id: `mock-placement-${Date.now()}`, questions };
      mockPlacementHistory.unshift({ id: mockPlacement.id, questions, createdAt: new Date().toISOString() });
      return {
        placementId: mockPlacement.id,
        questions: questions.map(({ answer: _answer, explanationVi: _explanationVi, ...question }) => question),
      };
    }
    return request<PlacementStartResponse>("/placement/start", {
      method: "POST",
      body: {},
      timeoutMs: GENERATE_PRACTICE_TIMEOUT_MS,
    });
  },

  submitPlacement: async (
    placementId: string,
    answers: Array<{ questionId: string; choice: string }>,
  ): Promise<PlacementResult> => {
    if (isMockMode) {
      if (!mockPlacement || mockPlacement.id !== placementId || answers.length !== 20) {
        throw new Error("Bài test không còn khả dụng. Hãy tạo bài test mới.");
      }
      const answerById = new Map(answers.map((answer) => [answer.questionId, answer.choice]));
      const scores = Object.fromEntries((['a1', 'a2', 'b1', 'b2', 'c1'] as LearningLevel[]).map((level) => {
        const questions = mockPlacement!.questions.filter((question) => question.level === level);
        const correct = questions.filter((question) => answerById.get(question.questionId) === question.answer).length;
        return [level, { correct, total: questions.length, passed: correct >= 3 }];
      })) as PlacementResult["scores"];
      let currentLevel: LearningLevel = "a1";
      for (const level of ['a1', 'a2', 'b1', 'b2', 'c1'] as LearningLevel[]) {
        if (!scores[level].passed) break;
        currentLevel = level;
      }
      const review = mockPlacement.questions.map((question) => {
        const choice = answerById.get(question.questionId) ?? "";
        return { questionId: question.questionId, choice, correctAnswer: question.answer, correct: choice === question.answer, explanationVi: question.explanationVi };
      });
      const history = mockPlacementHistory.find((item) => item.id === placementId);
      if (history) { history.result = { scores, currentLevel, review }; history.answers = answerById; history.completedAt = new Date().toISOString(); }
      if (mockProfile.onboarding) {
        mockProfile.onboarding = { ...mockProfile.onboarding, completed: true, placementStatus: "done", currentLevel, completedAt: new Date().toISOString() };
      }
      mockPlacement = null;
      return { scores, currentLevel, review };
    }
    return request<PlacementResult>(`/placement/${encodeURIComponent(placementId)}/submit`, {
      method: "POST",
      body: { answers },
    });
  },

  getPlacementHistory: async (limit = 20, cursor?: string): Promise<{ items: PlacementHistoryItem[]; nextCursor: string | null }> => {
    if (isMockMode) {
      const start = cursor ? Math.max(0, mockPlacementHistory.findIndex((item) => item.id === cursor) + 1) : 0;
      const page = mockPlacementHistory.slice(start, start + limit + 1);
      return { items: page.slice(0, limit).map((item) => ({ id: item.id, createdAt: item.createdAt, currentLevel: item.result?.currentLevel ?? null, scores: item.result?.scores ?? null, status: item.result ? "done" : "in_progress" })), nextCursor: page.length > limit ? page[limit - 1].id : null };
    }
    const query = new URLSearchParams({ limit: String(limit), ...(cursor ? { cursor } : {}) });
    return request(`/placement?${query.toString()}`);
  },

  getPlacement: async (placementId: string): Promise<PlacementDetail> => {
    if (isMockMode) {
      const item = mockPlacementHistory.find((candidate) => candidate.id === placementId);
      if (!item) throw new Error(strings.errors.apiNotFound);
      return {
        id: item.id, createdAt: item.createdAt, completedAt: item.completedAt ?? null,
        currentLevel: item.result?.currentLevel ?? null, scores: item.result?.scores ?? null, status: item.result ? "done" : "in_progress",
        questions: item.questions.map((question) => {
          const answer = item.result?.review.find((entry) => entry.questionId === question.questionId);
          const { answer: _answer, explanationVi: _explanationVi, ...publicQuestion } = question;
          return { ...publicQuestion, ...(answer ? { userAnswer: answer.choice, correctAnswer: answer.correctAnswer, correct: answer.correct, explanationVi: answer.explanationVi } : {}) };
        }),
      };
    }
    return request(`/placement/${encodeURIComponent(placementId)}`);
  },

  generateRoadmap: async (input: RoadmapGenerateInput): Promise<RoadmapDraftResponse> => {
    if (isMockMode) {
      const topic = input.vocabTopics[0];
      return {
        generatedBy: "template",
        draft: {
          title: `Lộ trình ${input.currentLevel ?? "a1"} đến ${input.targetLevel}`,
          goal: { purpose: input.purpose, targetLevel: input.targetLevel },
          currentLevel: input.currentLevel ?? "a1",
          source: input.source,
          steps: [
            ...(topic ? [{ id: "step_01", order: 1, title: topic.name, kind: "vocab_topic" as const, ref: topic.id, level: topic.level, done: false }] : []),
            { id: topic ? "step_02" : "step_01", order: topic ? 2 : 1, title: "Luyện ngữ pháp hiện tại đơn", kind: "grammar_lesson", ref: "mock-grammar-present-simple", level: 1, done: false },
          ],
        },
      };
    }
    return request<RoadmapDraftResponse>("/roadmap/generate", { method: "POST", body: input, timeoutMs: GENERATE_PRACTICE_TIMEOUT_MS });
  },

  createRoadmap: async (draft: RoadmapDraft): Promise<Roadmap> => {
    if (isMockMode) {
      const now = new Date().toISOString();
      mockRoadmaps.forEach((roadmap) => {
        if (roadmap.status === "active") Object.assign(roadmap, { status: "archived", updatedAt: now });
      });
      const roadmap: Roadmap = { ...draft, id: `mock-roadmap-${++mockRoadmapCounter}`, status: "active", createdAt: now, updatedAt: now };
      mockRoadmaps.unshift(roadmap);
      return { ...roadmap, steps: roadmap.steps.map((step) => ({ ...step })) };
    }
    return request<Roadmap>("/roadmaps", { method: "POST", body: { ...draft, status: "active" } });
  },

  getRoadmaps: async (): Promise<Roadmap[]> => {
    if (isMockMode) return mockRoadmaps.map(copyRoadmap).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
    return request<Roadmap[]>("/roadmaps");
  },

  getRoadmap: async (roadmapId: string): Promise<Roadmap> => {
    if (isMockMode) {
      const roadmap = mockRoadmaps.find((item) => item.id === roadmapId);
      if (!roadmap) throw new Error(strings.roadmaps.notFound);
      return copyRoadmap(roadmap);
    }
    return request<Roadmap>(`/roadmaps/${encodeURIComponent(roadmapId)}`);
  },

  updateRoadmapStep: async (roadmapId: string, stepId: string, done: boolean): Promise<Roadmap> => {
    if (isMockMode) {
      const roadmap = mockRoadmaps.find((item) => item.id === roadmapId);
      if (!roadmap || !roadmap.steps.some((step) => step.id === stepId)) throw new Error(strings.roadmaps.notFound);
      const updatedAt = new Date().toISOString();
      roadmap.steps = roadmap.steps.map((step) => {
        if (step.id !== stepId) return step;
        const { doneAt: _oldDoneAt, ...rest } = step;
        return { ...rest, done, ...(done ? { doneAt: updatedAt } : {}) };
      });
      roadmap.updatedAt = updatedAt;
      return copyRoadmap(roadmap);
    }
    return request<Roadmap>(`/roadmaps/${encodeURIComponent(roadmapId)}/steps/${encodeURIComponent(stepId)}`, {
      method: "PUT", body: { done },
    });
  },

  updateRoadmap: async (roadmapId: string, input: { title?: string; status?: Roadmap["status"] }): Promise<Roadmap> => {
    if (isMockMode) {
      const roadmap = mockRoadmaps.find((item) => item.id === roadmapId);
      if (!roadmap) throw new Error(strings.roadmaps.notFound);
      const updatedAt = new Date().toISOString();
      if (input.status === "active") mockRoadmaps.forEach((item) => {
        if (item.id !== roadmapId && item.status === "active") Object.assign(item, { status: "archived", updatedAt });
      });
      Object.assign(roadmap, input, { updatedAt });
      return copyRoadmap(roadmap);
    }
    return request<Roadmap>(`/roadmaps/${encodeURIComponent(roadmapId)}`, { method: "PUT", body: input });
  },

  deleteRoadmap: async (roadmapId: string): Promise<void> => {
    if (isMockMode) {
      const index = mockRoadmaps.findIndex((item) => item.id === roadmapId);
      if (index < 0) throw new Error(strings.roadmaps.notFound);
      mockRoadmaps.splice(index, 1);
      return;
    }
    await request<unknown>(`/roadmaps/${encodeURIComponent(roadmapId)}`, { method: "DELETE" });
  },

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
      mockHistoryItems.unshift({
        attemptId: `mock-att-${Date.now()}`,
        itemType: "word",
        itemId: input.wordId,
        wordId: input.wordId,
        gameType: "flashcard",
        skill: "vocabulary",
        topic: null,
        correct: input.quality >= 3,
        responseTimeMs: input.responseTimeMs,
        createdAt: new Date().toISOString(),
      });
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

  getPracticeProgress: async (): Promise<PracticeLevelProgress[]> => {
    if (isMockMode) return getMockPracticeProgress();
    return request<PracticeLevelProgress[]>("/practice/progress");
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
      const matchedQuestion =
        input.itemType === "question"
          ? [...mockQuestions, ...mockAiQuestions].find(
              (item) => item.id === input.itemId,
            )
          : undefined;
      mockHistoryItems.unshift({
        attemptId: `mock-att-${Date.now()}`,
        itemType: input.itemType,
        itemId: input.itemId,
        gameType: input.gameType,
        skill: input.skill,
        topic: input.topic ?? null,
        correct: input.correct,
        responseTimeMs: input.responseTimeMs,
        createdAt: new Date().toISOString(),
        ...(input.itemType === "word"
          ? { wordId: input.itemId }
          : {
              itemSource: matchedQuestion?.source ?? "curated",
              ...(matchedQuestion?.prompt ? { prompt: matchedQuestion.prompt } : {}),
              ...(matchedQuestion?.promptVi
                ? { promptVi: matchedQuestion.promptVi }
                : {}),
            }),
      });
      return;
    }
    await request<unknown>("/attempts", { method: "POST", body: input });
  },

  generatePractice: async (
    input: GeneratePracticeInput,
  ): Promise<GeneratePracticeResponse> => {
    if (isMockMode) {
      const result = getMockGeneratedPractice(input);
      const practiceSetId = `mock-practice-${Date.now()}-${mockPracticeSets.size}`;
      mockPracticeSets.set(practiceSetId, result);
      return { ...result, practiceSetId };
    }
    return request<GeneratePracticeResponse>("/practice/generate", {
      method: "POST",
      body: input,
      timeoutMs: GENERATE_PRACTICE_TIMEOUT_MS,
    });
  },
  getPracticeSet: async (setId: string): Promise<GeneratePracticeResponse> => isMockMode ? mockPracticeSets.get(setId) ?? Promise.reject(new Error(strings.game.noPlayableQuestions)) : request<GeneratePracticeResponse>(`/practice/sets/${encodeURIComponent(setId)}`),

  getHistory: async (
    limit = 20,
    cursor?: string,
  ): Promise<AttemptHistoryResponse> => {
    if (isMockMode) {
      return buildMockHistoryResponse(limit, cursor);
    }
    const query = new URLSearchParams({ limit: String(limit) });
    if (cursor) {
      query.set("cursor", cursor);
    }
    return request<AttemptHistoryResponse>(`/history?${query.toString()}`);
  },

  createSession: async (input: CreateSessionInput): Promise<QuestionSession> => {
    if (isMockMode) {
      const sessionId = input.sessionId ?? `mock-session-${Date.now()}-${++mockSessionCounter}`;
      const existing = mockSessions.find((session) => session.id === sessionId);
      if (existing) return copySession(existing);
      const now = new Date().toISOString();
      const session: QuestionSession = {
        ...input,
        id: sessionId,
        createdAt: now,
        completedAt: now,
        updatedAt: now,
        attemptCount: input.questions.length,
        correctCount: input.questions.filter((question) => question.correct).length,
        total: input.questions.length,
        questions: input.questions.map((question) => ({
          ...question,
          options: [...question.options],
        })),
      };
      mockSessions.unshift(session);
      return copySession(session);
    }
    return request<QuestionSession>("/sessions", {
      method: "POST",
      body: input,
    });
  },

  getSessions: async (
    limit = 20,
    cursor?: string,
  ): Promise<QuestionSessionListResponse> => {
    if (isMockMode) return buildMockSessions(limit, cursor);
    const query = new URLSearchParams({ limit: String(limit) });
    if (cursor) query.set("cursor", cursor);
    return request<QuestionSessionListResponse>(`/sessions?${query.toString()}`);
  },

  getSession: async (sessionId: string): Promise<QuestionSession> => {
    if (isMockMode) {
      const session = mockSessions.find((item) => item.id === sessionId);
      if (!session) throw new Error(strings.sessions.notFound);
      return copySession(session);
    }
    return request<QuestionSession>(`/sessions/${encodeURIComponent(sessionId)}`);
  },

  updateSessionResult: async (
    sessionId: string,
    input: UpdateSessionResultInput,
  ): Promise<QuestionSession> => {
    if (isMockMode) {
      const session = mockSessions.find((item) => item.id === sessionId);
      if (!session || input.answers.length !== session.questions.length) {
        throw new Error(strings.sessions.notFound);
      }
      const questions = session.questions.map((question, index) => {
        const answer = input.answers[index];
        const itemId = question.itemType === "word" ? question.wordId : question.questionId;
        if (answer.itemId !== itemId) throw new Error(strings.sessions.notFound);
        return { ...question, userAnswer: answer.userAnswer, correct: answer.correct };
      });
      session.questions = questions;
      session.attemptCount = questions.length;
      session.correctCount = questions.filter((question) => question.correct).length;
      session.completedAt = new Date().toISOString();
      session.updatedAt = session.completedAt;
      return copySession(session);
    }
    return request<QuestionSession>(`/sessions/${encodeURIComponent(sessionId)}/result`, {
      method: "PUT",
      body: input,
    });
  },

  deleteSession: async (sessionId: string): Promise<void> => {
    if (isMockMode) {
      const index = mockSessions.findIndex((item) => item.id === sessionId);
      if (index >= 0) mockSessions.splice(index, 1);
      return;
    }
    await request<unknown>(`/sessions/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
    });
  },

  sendChat: async (
    message: string,
    roadmap?: ChatRoadmapInput,
  ): Promise<{ reply: string; roadmapDraft?: RoadmapDraftResponse }> => {
    if (isMockMode) {
      const createdAt = new Date().toISOString();
      mockChatMessages.push({ id: `mock-chat-${mockChatMessages.length + 1}`, role: "user", text: message, createdAt });
      if (roadmap) {
        const roadmapDraft = await api.generateRoadmap({ ...roadmap, source: "chat" });
        mockChatMessages.push({ id: `mock-chat-${mockChatMessages.length + 1}`, role: "assistant", text: strings.chat.mockRoadmapReply, createdAt: new Date().toISOString(), roadmapDraft });
        return { reply: strings.chat.mockRoadmapReply, roadmapDraft };
      }
      mockChatMessages.push({ id: `mock-chat-${mockChatMessages.length + 1}`, role: "assistant", text: strings.chat.mockReply, createdAt: new Date().toISOString() });
      return {
        reply:
          strings.chat.mockReply,
      };
    }
    return request<{ reply: string; roadmapDraft?: RoadmapDraftResponse }>("/chat", {
      method: "POST",
      body: roadmap
        ? { message, intent: "roadmap", ...roadmap }
        : { message },
    });
  },
};
