import { createHash } from "node:crypto";
import { getTense, tenses } from "../../../mobile/data/tenses";
import type { ContentPackage, ContentQuestion } from "./content";

interface Subject {
  text: string;
  thirdPersonSingular: boolean;
  presentBe: "am" | "is" | "are";
  pastBe: "was" | "were";
}

interface Verb {
  base: string;
  thirdPerson: string;
  past: string;
  participle: string;
  ing: string;
  object: string;
}

const subjects: Subject[] = [
  { text: "I", thirdPersonSingular: false, presentBe: "am", pastBe: "was" },
  { text: "Maya", thirdPersonSingular: true, presentBe: "is", pastBe: "was" },
  { text: "Leo", thirdPersonSingular: true, presentBe: "is", pastBe: "was" },
  { text: "We", thirdPersonSingular: false, presentBe: "are", pastBe: "were" },
  {
    text: "The students",
    thirdPersonSingular: false,
    presentBe: "are",
    pastBe: "were",
  },
  {
    text: "My parents",
    thirdPersonSingular: false,
    presentBe: "are",
    pastBe: "were",
  },
  { text: "You", thirdPersonSingular: false, presentBe: "are", pastBe: "were" },
  {
    text: "The manager",
    thirdPersonSingular: true,
    presentBe: "is",
    pastBe: "was",
  },
];

const verbs: Verb[] = [
  {
    base: "work",
    thirdPerson: "works",
    past: "worked",
    participle: "worked",
    ing: "working",
    object: "on a project",
  },
  {
    base: "water",
    thirdPerson: "waters",
    past: "watered",
    participle: "watered",
    ing: "watering",
    object: "the plants",
  },
  {
    base: "visit",
    thirdPerson: "visits",
    past: "visited",
    participle: "visited",
    ing: "visiting",
    object: "the library",
  },
  {
    base: "clean",
    thirdPerson: "cleans",
    past: "cleaned",
    participle: "cleaned",
    ing: "cleaning",
    object: "the kitchen",
  },
  {
    base: "prepare",
    thirdPerson: "prepares",
    past: "prepared",
    participle: "prepared",
    ing: "preparing",
    object: "dinner",
  },
  {
    base: "study",
    thirdPerson: "studies",
    past: "studied",
    participle: "studied",
    ing: "studying",
    object: "English",
  },
  {
    base: "organize",
    thirdPerson: "organizes",
    past: "organized",
    participle: "organized",
    ing: "organizing",
    object: "the files",
  },
  {
    base: "repair",
    thirdPerson: "repairs",
    past: "repaired",
    participle: "repaired",
    ing: "repairing",
    object: "the bicycle",
  },
];

const cues: Record<string, string[]> = {
  present_simple: [
    "every morning",
    "on weekdays",
    "each afternoon",
    "every Saturday",
    "before breakfast",
    "after class",
    "once a week",
    "in the evening",
  ],
  present_continuous: [
    "right now",
    "at the moment",
    "currently",
    "this afternoon",
    "today",
    "while everyone is busy",
    "just now",
    "at present",
  ],
  present_perfect: [
    "already",
    "this week",
    "so far",
    "recently",
    "in recent months",
    "just",
    "during the current week",
    "in the past few days",
  ],
  present_perfect_continuous: [
    "for two hours",
    "since 8 a.m.",
    "all morning",
    "for several weeks",
    "since Monday",
    "for a while",
    "since lunchtime",
    "for three months",
  ],
  simple_past: [
    "yesterday",
    "last Saturday",
    "two days ago",
    "in 2020",
    "earlier this morning",
    "last month",
    "after work yesterday",
    "the previous evening",
  ],
  past_continuous: [
    "at 8 p.m. yesterday",
    "when the lights went out",
    "while the guests were arriving",
    "at this time last night",
    "when the phone rang",
    "during the storm",
    "as the class began",
    "at noon yesterday",
  ],
  past_perfect: [
    "before the meeting began",
    "by the time the guests arrived",
    "before noon yesterday",
    "before the manager called",
    "before the train left",
    "by the end of the morning",
    "before the rain started",
    "before the doors opened",
  ],
  past_perfect_continuous: [
    "for two hours before the meeting began",
    "for a week before the guests arrived",
    "since dawn before the bus came",
    "for months before the move",
    "for an hour before the phone rang",
    "all morning before lunch started",
    "for days before the deadline passed",
    "since Monday before the office closed",
  ],
  future_simple: [
    "tomorrow",
    "next Saturday",
    "later this evening",
    "in a few days",
    "next month",
    "soon",
    "after the meeting",
    "this time next year",
  ],
  future_continuous: [
    "at 8 p.m. tomorrow",
    "this time next week",
    "when you arrive tomorrow",
    "at noon on Friday",
    "during the trip next month",
    "all afternoon tomorrow",
    "when the event begins",
    "at this time tomorrow",
  ],
  future_perfect: [
    "by Friday",
    "before the guests arrive",
    "by the end of this month",
    "before noon tomorrow",
    "by next summer",
    "by the time the meeting starts",
    "by the time you return",
    "before the deadline",
  ],
  future_perfect_continuous: [
    "for two years by next June",
    "for an hour by noon tomorrow",
    "for several months by the end of the year",
    "for a week by Friday",
    "for three hours by the time you arrive",
    "for a decade by 2030",
    "for six months by next spring",
    "for two days by Monday",
  ],
  near_future: [
    "this weekend",
    "tomorrow morning",
    "later today",
    "next month",
    "on Saturday",
    "after lunch",
    "soon",
    "this evening",
  ],
};

const tenseExplanations: Record<string, string> = {
  present_simple: "The present simple is used for habits and regular routines.",
  present_continuous:
    "The present continuous describes an action in progress around now.",
  present_perfect:
    "The present perfect connects a past action with the present.",
  present_perfect_continuous:
    "The present perfect continuous emphasizes duration continuing to now.",
  simple_past: "The simple past describes a completed action in the past.",
  past_continuous:
    "The past continuous describes an action in progress at a past time.",
  past_perfect:
    "The past perfect marks an action completed before another past event.",
  past_perfect_continuous:
    "The past perfect continuous emphasizes duration before a past point.",
  future_simple:
    "The future simple expresses a prediction, decision, or future action.",
  future_continuous:
    "The future continuous describes an action in progress at a future time.",
  future_perfect:
    "The future perfect describes completion before a future time.",
  future_perfect_continuous:
    "The future perfect continuous emphasizes duration up to a future point.",
  near_future:
    "Be going to is commonly used for plans and predictions based on evidence.",
};

function hash(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 20);
}

function stableOrder<T>(items: readonly T[], seed: string): T[] {
  return items
    .map((item, index) => ({
      item,
      index,
      order: createHash("sha256")
        .update(`${seed}:${index}:${String(item)}`)
        .digest("hex"),
    }))
    .sort((left, right) => left.order.localeCompare(right.order))
    .map(({ item }) => item);
}

function conjugate(tenseId: string, subject: Subject, verb: Verb): string {
  switch (tenseId) {
    case "present_simple":
      return subject.thirdPersonSingular ? verb.thirdPerson : verb.base;
    case "present_continuous":
      return `${subject.presentBe} ${verb.ing}`;
    case "present_perfect":
      return `${subject.thirdPersonSingular ? "has" : "have"} ${verb.participle}`;
    case "present_perfect_continuous":
      return `${subject.thirdPersonSingular ? "has" : "have"} been ${verb.ing}`;
    case "simple_past":
      return verb.past;
    case "past_continuous":
      return `${subject.pastBe} ${verb.ing}`;
    case "past_perfect":
      return `had ${verb.participle}`;
    case "past_perfect_continuous":
      return `had been ${verb.ing}`;
    case "future_simple":
      return `will ${verb.base}`;
    case "future_continuous":
      return `will be ${verb.ing}`;
    case "future_perfect":
      return `will have ${verb.participle}`;
    case "future_perfect_continuous":
      return `will have been ${verb.ing}`;
    case "near_future":
      return `${subject.presentBe} going to ${verb.base}`;
    default:
      throw new Error(`No original exercise pattern for tense ${tenseId}`);
  }
}

function candidateForms(verb: Verb): string[] {
  return [
    verb.base,
    verb.thirdPerson,
    verb.past,
    verb.participle,
    verb.ing,
    `am ${verb.ing}`,
    `is ${verb.ing}`,
    `are ${verb.ing}`,
    `was ${verb.ing}`,
    `were ${verb.ing}`,
    `has ${verb.participle}`,
    `have ${verb.participle}`,
    `had ${verb.participle}`,
    `will ${verb.base}`,
    `will be ${verb.ing}`,
    `will have ${verb.participle}`,
    `will have been ${verb.ing}`,
    `am going to ${verb.base}`,
    `is going to ${verb.base}`,
    `are going to ${verb.base}`,
  ];
}

function choiceOptions(
  tenseId: string,
  answer: string,
  subject: Subject,
  verb: Verb,
  seed: string,
): string[] {
  const allCandidates =
    tenseId === "near_future"
      ? [
          `am going to ${verb.base}`,
          `is going to ${verb.base}`,
          `are going to ${verb.base}`,
          `${subject.presentBe} going to ${verb.thirdPerson}`,
          `am going ${verb.base}`,
          `is going ${verb.base}`,
          `are going ${verb.base}`,
        ]
      : candidateForms(verb);
  const candidates = [...new Set(allCandidates)]
    .filter((candidate) => candidate !== answer)
    .slice(0, 12);
  const distractors = stableOrder(candidates, seed).slice(0, 3);
  return stableOrder([answer, ...distractors], `${seed}:choices`);
}

function createQuestion(
  tenseId: string,
  lessonId: string,
  topicId: string,
  title: string,
  index: number,
  subject: Subject,
  verb: Verb,
): ContentQuestion {
  const cue = cues[tenseId][index];
  const answer = conjugate(tenseId, subject, verb);
  const gameType =
    index < 4
      ? "multiple_choice"
      : index < 6
        ? "fill_blank"
        : "arrange_sentence";
  const sentence = `${subject.text} ${answer} ${verb.object} ${cue}.`;
  const prompt =
    gameType === "arrange_sentence"
      ? `Arrange the words to make a correct ${title} sentence.`
      : tenseId === "near_future"
        ? `Use the "be going to" form: ${subject.text} ___ ${verb.object} ${cue}.`
        : `Use ${title} to complete: ${subject.text} ___ ${verb.object} ${cue}.`;
  const options =
    gameType === "arrange_sentence"
      ? stableOrder(sentence.replace(/[.!?]$/, "").split(" "), `${tenseId}:${index}`)
      : choiceOptions(tenseId, answer, subject, verb, `${tenseId}:${index}`);
  const id = `q_${hash(`${tenseId}:${gameType}:${prompt}:${answer}`)}`;

  return {
    id,
    lessonId,
    skill: "grammar",
    gameType,
    topic: topicId,
    level: 1,
    prompt,
    options,
    answer: gameType === "arrange_sentence" ? sentence : answer,
    explanation: `${tenseExplanations[tenseId]} The cue "${cue}" gives the time context; use "${answer}" for this subject.`,
    reviewed: false,
  };
}

export function generateGrammarPackages(): ContentPackage[] {
  return tenses.map((tense) => {
    const tenseId = tense.link.split("/").pop();
    if (!tenseId || !getTense(tenseId)?.trim() || !cues[tenseId]) {
      throw new Error(`Missing source content or original question pattern for ${tense.title}`);
    }

    const lessonId = tenseId;
    const topicId = `grammar_${tenseId}`;
    const topic = { id: topicId, skill: "grammar", title: tense.title };
    const lesson = {
      id: lessonId,
      skill: "grammar",
      topic: topicId,
      level: 1,
      title: tense.title,
      content: `Practice the form and use of ${tense.title} with original examples.`,
    };
    const questions = subjects.map((subject, index) =>
      createQuestion(
        tenseId,
        lessonId,
        topicId,
        tense.title,
        index,
        subject,
        verbs[index],
      ),
    );

    return { topic, lesson, questions };
  });
}
