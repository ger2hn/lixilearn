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
  const reviewedByQuestionId = new Map<string, boolean>();
  const questionDocuments = documents.filter(
    (document) => document.collection === "questions",
  );

  for (let offset = 0; offset < questionDocuments.length; offset += 400) {
    const chunk = questionDocuments.slice(offset, offset + 400);
    const snapshots = await db.getAll(
      ...chunk.map((document) =>
        db.collection(document.collection).doc(document.id),
      ),
    );
    snapshots.forEach((snapshot, index) => {
      reviewedByQuestionId.set(
        chunk[index].id,
        snapshot.data()?.reviewed === true,
      );
    });
  }

  for (let offset = 0; offset < documents.length; offset += 400) {
    const batch = db.batch();
    for (const document of documents.slice(offset, offset + 400)) {
      const sourceReviewed =
        "reviewed" in document.data && document.data.reviewed === true;
      const data =
        document.collection === "questions" &&
        (reviewedByQuestionId.get(document.id) === true ||
          sourceReviewed)
          ? { ...document.data, reviewed: true }
          : document.data;
      batch.set(
        db.collection(document.collection).doc(document.id),
        { ...data },
        { merge: true },
      );
    }
    await batch.commit();
  }
}
