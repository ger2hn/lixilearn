import a from "@/assets/json/oxford_words/a.json";
import b from "@/assets/json/oxford_words/b.json";
import c from "@/assets/json/oxford_words/c.json";
import d from "@/assets/json/oxford_words/d.json";
import e from "@/assets/json/oxford_words/e.json";
import f from "@/assets/json/oxford_words/f.json";
import g from "@/assets/json/oxford_words/g.json";
import h from "@/assets/json/oxford_words/h.json";
import i from "@/assets/json/oxford_words/i.json";
import j from "@/assets/json/oxford_words/j.json";
import k from "@/assets/json/oxford_words/k.json";
import l from "@/assets/json/oxford_words/l.json";
import m from "@/assets/json/oxford_words/m.json";
import n from "@/assets/json/oxford_words/n.json";
import o from "@/assets/json/oxford_words/o.json";
import p from "@/assets/json/oxford_words/p.json";
import q from "@/assets/json/oxford_words/q.json";
import r from "@/assets/json/oxford_words/r.json";
import s from "@/assets/json/oxford_words/s.json";
import t from "@/assets/json/oxford_words/t.json";
import u from "@/assets/json/oxford_words/u.json";
import v from "@/assets/json/oxford_words/v.json";
import w from "@/assets/json/oxford_words/w.json";
import x from "@/assets/json/oxford_words/x.json";
import y from "@/assets/json/oxford_words/y.json";
import z from "@/assets/json/oxford_words/z.json";
import type { VocabularyWord } from "@/types/vocabulary";
import vocabularyLevels from "@/data/vocabulary-levels.json";

const levelByWordId = vocabularyLevels as Record<string, 1 | 2 | 3 | 4>;

const wordsByLetter = {
  A: a,
  B: b,
  C: c,
  D: d,
  E: e,
  F: f,
  G: g,
  H: h,
  I: i,
  J: j,
  K: k,
  L: l,
  M: m,
  N: n,
  O: o,
  P: p,
  Q: q,
  R: r,
  S: s,
  T: t,
  U: u,
  V: v,
  W: w,
  X: x,
  Y: y,
  Z: z,
};

export const getAllVocabularyData = (): {
  allWords: VocabularyWord[];
  legacyIdToWordId: Map<string, string>;
} => {
  const allWords: VocabularyWord[] = [];
  const legacyIdToWordId = new Map<string, string>();

  Object.entries(wordsByLetter).forEach(([letter, jsonData]) => {
    if (!Array.isArray(jsonData)) {
      return;
    }

    jsonData.forEach((word, index) => {
      allWords.push({
        ...word,
        level: levelByWordId[word.id],
        status: "Unknown",
        starred: false,
      });
      legacyIdToWordId.set(
        `${letter.toLowerCase()}_${word.word}_${index}`,
        word.id,
      );
    });
  });

  return { allWords, legacyIdToWordId };
};

export const getPosColor = (pos: string) => {
  switch (pos) {
    case "verb":
      return { light: "#F8E2DD", main: "#E35F34", dark: "#C5502C" };
    case "noun":
      return { light: "#F3ECD8", main: "#DBC174", dark: "#BA9F54" };
    case "adjective":
      return { light: "#DCE7F7", main: "#5B8AC5", dark: "#4A73A5" };
    case "adverb":
      return { light: "#DDF3E7", main: "#5BC58A", dark: "#4AA575" };
    case "preposition":
      return { light: "#F3DCE7", main: "#C55B8A", dark: "#A54A73" };
    default:
      return { light: "#E8E8E8", main: "#888888", dark: "#666666" };
  }
};
