# Tiến độ báo cáo dự án

Ngày cập nhật: 08/12/2026

- [x] Đọc yêu cầu đính kèm, AGENTS.md, HANDOFF.md, mọi PROGRESS.md, README và docs/AUDIT.md; đối chiếu Git. Không tìm thấy `De_cuong_DACN2*.docx` trong repo.
- [x] Mục 1–4: tổng quan/kiến trúc, module, công nghệ, Firestore và seed đã ghi tại `docs/PROJECT_REPORT.md`.
- [x] Mục 5: AI/ML, dữ liệu, kết quả, diễn giải và API serving; số liệu chép từ artifacts, không chạy lại.
- [x] Mục 6–10: thuật toán, kiểm thử, quy trình, danh sách cần làm, phụ lục và kết luận.
- [x] Rà soát các lệch tài liệu/code, giới hạn chưa kiểm chứng, và trạng thái hiện hành của phát hiện trong audit.
- [x] Bổ sung CI riêng theo từng model, paired CI và bảng dependency theo phiên bản khai báo.

## Hoàn tất

- Báo cáo đủ 10 mục tại `docs/PROJECT_REPORT.md`.
- Tình trạng tổng: [XONG]. Các nội dung chưa kiểm chứng được nêu ở phần 5, 7, 9 và Kết luận.
- Chỉ hai file tài liệu này được tạo/sửa; không chạy test, không huấn luyện, không gọi Firebase, không commit và không git add.

## Phạm vi và ghi chú tiếp quản

- Chỉ sửa `docs/PROJECT_REPORT.md` và file này; không sửa code, không commit, không ghi Firebase, không chạy test/huấn luyện.
- Worktree lúc bắt đầu sạch, nhánh `feat/integration`, HEAD `f911fcb`; `main` ở `290454f`, còn 95 commit trên nhánh hiện tại chưa merge.
- Dataset HLR không có trong `ml-service/data/raw` hiện tại. Results/models có thật trong workspace nhưng bị `.gitignore` loại khỏi Git; số liệu được lấy nguyên từ artifacts.
- Điểm lệch tài liệu/code cần nêu trong báo cáo: `AGENTS.md` còn mô tả Expo 53 và FastAPI là việc sau; code/README/PROGRESS thực tế là Expo 54, FastAPI `/predict` và tích hợp server `/recommend` đã có. `ml-service/PROGRESS.md` mục Bước tiếp theo cũng còn ghi chờ tích hợp, nhưng server code/PROGRESS và HANDOFF ghi tích hợp xong. Cuối `ml-service/results/comparison.md` còn câu cũ “Chưa xây API `/predict`”.
