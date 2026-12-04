import { db } from "../firebase";
import {
  validateContentPackages,
  type ContentPackage,
  type ContentQuestion,
  type ContentLesson,
  type ContentTopic,
} from "./content";

interface SeedDocument {
  collection: "topics" | "lessons" | "questions";
  id: string;
  data: ContentTopic | ContentLesson | ContentQuestion;
}

function packageDocuments(contentPackage: ContentPackage): SeedDocument[] {
  return [
    {
      collection: "topics",
      id: contentPackage.topic.id,
      data: contentPackage.topic,
    },
    {
      collection: "lessons",
      id: contentPackage.lesson.id,
      data: contentPackage.lesson,
    },
    ...contentPackage.questions.map((question) => ({
      collection: "questions" as const,
      id: question.id,
      data: question,
    })),
  ];
}

export async function seedContentPackages(
  packages: ContentPackage[],
): Promise<void> {
  validateContentPackages(packages);
  const documents = packages.flatMap(packageDocuments);

  for (let offset = 0; offset < documents.length; offset += 400) {
    const batch = db.batch();
    for (const document of documents.slice(offset, offset + 400)) {
      batch.set(
        db.collection(document.collection).doc(document.id),
        { ...document.data },
        { merge: true },
      );
    }
    await batch.commit();
  }
}
