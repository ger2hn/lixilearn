import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  validateContentPackages,
  type ContentPackage,
} from "./content";

async function findGrammarJsonFiles(grammarDirectory: string): Promise<string[]> {
  const entries = await readdir(grammarDirectory, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => path.join(grammarDirectory, entry.name))
    .sort();
}

export async function loadContentPackages(
  grammarDirectory: string,
): Promise<ContentPackage[]> {
  const files = await findGrammarJsonFiles(grammarDirectory);
  if (files.length === 0) {
    throw new Error(`No grammar content JSON files found in ${grammarDirectory}`);
  }

  const packages: unknown[] = [];
  for (const file of files) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(await readFile(file, "utf8"));
    } catch (error) {
      throw new Error(`Could not parse grammar content file ${path.basename(file)}`, {
        cause: error,
      });
    }
    packages.push(parsed);
  }

  try {
    validateContentPackages(packages);
  } catch (error) {
    const packageIndex = error instanceof Error
      ? error.message.match(/^Content package (\d+)\b/)?.[1]
      : undefined;
    const file = packageIndex === undefined ? undefined : files[Number(packageIndex)];
    if (file && error instanceof Error) {
      throw new Error(
        `Invalid grammar content file ${path.basename(file)}: ${error.message}`,
        { cause: error },
      );
    }
    throw error;
  }
  return packages;
}
