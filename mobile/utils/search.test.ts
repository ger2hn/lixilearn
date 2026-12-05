import { filterBySearch, normalizeSearchText } from "./search";

describe("search helpers", () => {
  it("normalizes Vietnamese accents and đ", () => {
    expect(normalizeSearchText("Đặng Thị Đơn")).toBe("dang thi don");
  });

  it("matches by accent-insensitive English or Vietnamese names", () => {
    const topics = [
      { english: "Simple Present", vietnamese: "Hiện tại đơn" },
      { english: "Past Continuous", vietnamese: "Quá khứ tiếp diễn" },
    ];

    expect(
      filterBySearch(topics, "hien tai don", (topic) => [
        topic.english,
        topic.vietnamese,
      ]),
    ).toEqual([topics[0]]);
    expect(
      filterBySearch(topics, "PAST cont", (topic) => [
        topic.english,
        topic.vietnamese,
      ]),
    ).toEqual([topics[1]]);
  });

  it("returns all items for an empty query", () => {
    const items = [{ name: "A" }, { name: "B" }];
    expect(filterBySearch(items, "  ", (item) => [item.name])).toEqual(items);
  });
});
