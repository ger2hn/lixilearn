import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  validateContentPackages,
  type ContentPackage,
} from "./content";

async function findJsonFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        return findJsonFiles(entryPath);
      }
      return entry.isFile() && entry.name.endsWith(".json") ? [entryPath] : [];
    }),
  );
  return nested.flat().sort();
}

export async function loadContentPackages(
  contentDirectory: string,
): Promise<ContentPackage[]> {
  const files = await findJsonFiles(contentDirectory);
  if (files.length === 0) {
    throw new Error(`No content JSON files found in ${contentDirectory}`);
  }

  const packages: unknown[] = [];
  for (const file of files) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(await readFile(file, "utf8"));
    } catch (error) {
      throw new Error(`Could not parse content file ${file}`, { cause: error });
    }
    packages.push(parsed);
  }

  validateContentPackages(packages);
  return packages;
}
