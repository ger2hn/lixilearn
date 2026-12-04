# PROGRESS - server

Cập nhật lần cuối: 2026-12-04 bởi Copilot   Nhánh: feat/server   Commit mới nhất trước bước 5: dd17cf5

## Trạng thái
`typecheck` pass; 31 test không cần Emulator pass (6 test Emulator bị skip khi Emulator tắt). Test tích hợp bổ sung cho `POST /api/attempts` gửi `itemType: "word"` hiện thất bại với HTTP 400; chưa sửa logic theo yêu cầu.

## Đã xong
- [x] Bước 1: khởi tạo Express + TypeScript, env, cấu hình Firebase Emulator, `/health`, Vitest và README hướng dẫn chạy (commit của bước này).
- [x] Bước 2: Firebase Admin/Auth Emulator, Bearer token middleware và GET/PUT `/api/me` (commit `f7c86ac`).
- [x] Bước 3: SM-2 thuần, test trước khi viết service, quality 0–5, ease tối thiểu 1.3, reset và dueAt (commit `4a6bf48`).
- [x] Bước 4: review, attempts, progress và bookmark; attempt/progress ghi cùng transaction, trường lịch sử được tính trước khi ghi (commit `459f6a7`).
- [x] Bước 5: sinh 13 lesson grammar nguyên bản, 104 câu (8/bài), validate, seed idempotent và GET `/api/lessons`, `/api/questions`; filter rỗng được hiểu là không lọc; Oxford content bỏ theo quyết định chủ dự án.
- [x] Bước 6: `/api/chat` proxy Gemini có rate limit, `/api/recommend` SRS fallback (commit `c7990a9`).
- [x] Bước 7: Firestore rules, Supertest và test tích hợp Auth/Firestore Emulator (commit `1cf629e`).

## Đang làm (dở dang)
- Chưa có bước nào dở dang.

## Chưa làm
- Không còn bước nào trong phạm vi được giao.

## Vướng mắc / cần chủ dự án quyết định
- `POST /api/attempts` hiện từ chối trường request `itemType`; test tích hợp mới tái hiện HTTP 400 dù hợp đồng API quy định client gửi `itemType`. Chờ quyết định trước khi sửa logic.
- Chủ dự án đã chọn gồm Near Future (13 mục) và bỏ nội dung Oxford.
- Một số lỗi định dạng/mô tả trong `mobile/data/tenses.ts` được giữ nguyên theo yêu cầu không sửa ngoài `/server`; nội dung luyện tập mới được viết độc lập, 0 câu bị loại.

## Quyết định kỹ thuật đã đưa ra
- Dùng Express, TypeScript strict, Vitest và Firebase Admin SDK; cấu hình Emulator theo project `demo-lixilearn`.
- Các thay đổi và lệnh npm chỉ đặt trong `/server`.
- Chưa gọi ML service vì chưa có hợp đồng request/response `/predict`; giữ kết quả SRS với `probability: null`.
- Tạo câu hỏi grammar nguyên bản, dùng `lessonId` trong question theo xác nhận của chủ dự án; mọi câu được tạo có `reviewed: false`.

## Cách chạy và kiểm tra nhanh
- `npm --prefix server run dev`
- `npm --prefix server run typecheck`
- `npm --prefix server test`
- `npm --prefix server run emulator` (cần cài Java và Firebase CLI)
- Với Emulator đang chạy: đặt `RUN_FIRESTORE_INTEGRATION=true`, `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`, `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`, rồi chạy `npm test`.

## Bước tiếp theo đề xuất
1. Duyệt tay nội dung grammar có `reviewed: false`.
2. Khi có hợp đồng ML `/predict`, nối `/recommend` và giữ fallback SRS.
