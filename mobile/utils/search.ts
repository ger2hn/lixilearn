export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();
}

export function filterBySearch<T>(
  items: readonly T[],
  query: string,
  getSearchableText: (item: T) => readonly string[],
): T[] {
  const normalizedQuery = normalizeSearchText(query.trim());
  if (!normalizedQuery) {
    return [...items];
  }

  return items.filter((item) =>
    getSearchableText(item).some((text) =>
      normalizeSearchText(text).includes(normalizedQuery),
    ),
  );
}
