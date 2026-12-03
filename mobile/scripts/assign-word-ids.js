const fs = require("fs");
const path = require("path");

const WORDS_DIR = path.resolve(__dirname, "../assets/json/oxford_words");
const VALID_ID_REGEX = /^[a-z0-9_]+$/;

/**
 * Chuẩn hóa chuỗi thành slug chỉ gồm chữ thường, số và dấu gạch dưới.
 */
function slug(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function main() {
  const files = fs
    .readdirSync(WORDS_DIR)
    .filter((file) => file.endsWith(".json"))
    .sort();

  const baseCounts = new Map();
  const seenIds = new Set();
  let totalWords = 0;
  let duplicateBaseCount = 0;

  for (const file of files) {
    const filePath = path.join(WORDS_DIR, file);
    const entries = JSON.parse(fs.readFileSync(filePath, "utf8"));

    if (!Array.isArray(entries)) {
      throw new Error(`Expected array in ${file}`);
    }

    const updated = entries.map((entry) => {
      const wordSlug = slug(entry.word);
      const posSlug = slug(entry.pos);

      if (!wordSlug || !posSlug) {
        throw new Error(
          `Cannot generate slug for word="${entry.word}" pos="${entry.pos}" in ${file}`
        );
      }

      const baseId = `${wordSlug}_${posSlug}`;
      const prevCount = baseCounts.get(baseId) || 0;
      let count = prevCount + 1;
      let finalId = count === 1 ? baseId : `${baseId}_${count}`;

      if (count > 1) {
        duplicateBaseCount += 1;
      }

      while (seenIds.has(finalId)) {
        count += 1;
        finalId = `${baseId}_${count}`;
      }

      baseCounts.set(baseId, count);

      if (!VALID_ID_REGEX.test(finalId)) {
        throw new Error(`Invalid generated id "${finalId}" in ${file}`);
      }

      seenIds.add(finalId);
      totalWords += 1;

      const { id: _oldId, ...rest } = entry;
      return {
        id: finalId,
        ...rest,
      };
    });

    fs.writeFileSync(filePath, `${JSON.stringify(updated, null, 2)}\n`, "utf8");
  }

  // Kiểm tra lần cuối toàn bộ file sau khi ghi để chắc chắn không trùng id
  const verifyIds = new Set();
  let verifiedTotal = 0;
  for (const file of files) {
    const entries = JSON.parse(
      fs.readFileSync(path.join(WORDS_DIR, file), "utf8")
    );
    for (const entry of entries) {
      if (!entry.id || !VALID_ID_REGEX.test(entry.id)) {
        throw new Error(`Verification failed: invalid id "${entry.id}" in ${file}`);
      }
      if (verifyIds.has(entry.id)) {
        throw new Error(`Verification failed: duplicate id "${entry.id}" in ${file}`);
      }
      verifyIds.add(entry.id);
      verifiedTotal += 1;
    }
  }

  console.log(
    `Assigned ${verifiedTotal} unique word IDs across ${files.length} files (${duplicateBaseCount} duplicate (word, pos) suffixes).`
  );
}

main();
