export function tokenizeSentence(sentence: string): string[] {
  return sentence.trim().split(/\s+/).filter(Boolean);
}

export function shuffleSentenceTokens(sentence: string, seed: string): string[] {
  const tokens = tokenizeSentence(sentence);
  const original = [...tokens];
  let state = 2166136261;
  for (const character of seed) {
    state = Math.imul(state ^ character.charCodeAt(0), 16777619) >>> 0;
  }
  for (let index = tokens.length - 1; index > 0; index -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const swapIndex = state % (index + 1);
    [tokens[index], tokens[swapIndex]] = [tokens[swapIndex], tokens[index]];
  }
  if (tokens.length > 1 && tokens.every((token, index) => token === original[index])) {
    [tokens[0], tokens[1]] = [tokens[1], tokens[0]];
  }
  return tokens;
}

export function getFillBlankHint(answer: string, revealFirstLetter = false): string {
  let revealed = false;
  return Array.from(answer.trim()).map((character) => {
    if (/\s/.test(character)) return "  ";
    if (!revealed && revealFirstLetter) {
      revealed = true;
      return character;
    }
    return "_";
  }).join(" ");
}

export function isArrangedSentenceCorrect(submitted: string, expected: string): boolean {
  const normalize = (sentence: string) => sentence
    .replace(/\s+([.,!?;:])/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase();
  return normalize(submitted) === normalize(expected);
}
