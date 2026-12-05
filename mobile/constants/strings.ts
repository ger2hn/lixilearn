export const strings = {
  search: {
    grammarPlaceholder: "Tìm kiếm chủ đề",
    tensesPlaceholder: "Tìm kiếm thì",
    clear: "Xóa nội dung tìm kiếm",
    noResults: "Không tìm thấy kết quả",
    tenseCategory: "Thì",
    sentenceCategory: "Loại câu",
  },
  grammarBookmarks: {
    title: "Đã lưu",
    empty: "Bạn chưa lưu thì hoặc loại câu nào.",
    loadError: "Không thể tải danh sách đã lưu.",
    saveError: "Không thể cập nhật danh sách đã lưu.",
    sessionRequired: "Không thể xác định tài khoản để lưu chủ đề.",
  },
} as const;

export const grammarSearchNames = {
  tenses: {
    present_simple: "Hiện tại đơn",
    present_continuous: "Hiện tại tiếp diễn",
    present_perfect: "Hiện tại hoàn thành",
    present_perfect_continuous: "Hiện tại hoàn thành tiếp diễn",
    simple_past: "Quá khứ đơn",
    past_continuous: "Quá khứ tiếp diễn",
    past_perfect: "Quá khứ hoàn thành",
    past_perfect_continuous: "Quá khứ hoàn thành tiếp diễn",
    future_simple: "Tương lai đơn",
    future_continuous: "Tương lai tiếp diễn",
    future_perfect: "Tương lai hoàn thành",
    future_perfect_continuous: "Tương lai hoàn thành tiếp diễn",
    near_future: "Tương lai gần",
  },
  sentences: {
    passive_voice: "Câu bị động",
    reported_speech: "Câu tường thuật",
    conditional_sentences: "Câu điều kiện",
    wish_sentences: "Câu ước",
    question_tags: "Câu hỏi đuôi",
    imperative_sentences: "Câu mệnh lệnh",
    comparison_sentences: "Câu so sánh",
    exclamatory_sentences: "Câu cảm thán",
  },
} as const;
