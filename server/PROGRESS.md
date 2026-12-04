# PROGRESS - server

Cập nhật lần cuối: 2026-12-04 bởi Copilot   Nhánh: feat/server   Commit trước lần sửa này: 6642de8

## Trạng thái
`typecheck` pass; 49/49 test pass khi Auth/Firestore Emulator bật, không có test bị skip.

## Đã xong
- [x] Bước 1: khởi tạo Express + TypeScript, env, cấu hình Firebase Emulator, `/health`, Vitest và README hướng dẫn chạy (commit của bước này).
- [x] Bước 2: Firebase Admin/Auth Emulator, Bearer token middleware và GET/PUT `/api/me` (commit `f7c86ac`).
- [x] Bước 3: SM-2 thuần, test trước khi viết service, quality 0–5, ease tối thiểu 1.3, reset và dueAt (commit `4a6bf48`).
- [x] Bước 4: review, attempts, progress và bookmark; `POST /api/attempts` phân biệt question/word, question phải tồn tại và không cập nhật progress, word cập nhật SM-2 cùng đúng một attempt trong transaction; trường lịch sử lấy từ trạng thái trước lượt.
- [x] Bước 5: sinh 13 lesson grammar nguyên bản, 104 câu (8/bài), validate, seed idempotent và GET `/api/lessons`, `/api/questions`; filter rỗng được hiểu là không lọc; Oxford content bỏ theo quyết định chủ dự án.
- [x] Bước 6: `/api/chat` proxy Gemini có rate limit, `/api/recommend` SRS fallback (commit `c7990a9`).
- [x] Bước 7: Firestore rules, Supertest và test tích hợp Auth/Firestore Emulator (commit `1cf629e`).
- [x] Bước 8: tích hợp ML `/predict` vào `/api/recommend`; xếp hạng xác suất thấp trước, lưu predictions không chặn phản hồi và fallback SRS khi ML unavailable (commit `6642de8`; live emulator check hoàn tất).

## Đang làm (dở dang)
- Chưa có bước nào dở dang.

## Chưa làm
- Không còn bước nào trong phạm vi được giao.

## Vướng mắc / cần chủ dự án quyết định
- Không còn vướng mắc chặn trong phạm vi được giao. Chủ dự án đã chọn gồm Near Future (13 mục) và bỏ nội dung Oxford.
- Một số lỗi định dạng/mô tả trong `mobile/data/tenses.ts` được giữ nguyên theo yêu cầu không sửa ngoài `/server`; nội dung luyện tập mới được viết độc lập, 0 câu bị loại.

## Quyết định kỹ thuật đã đưa ra
- Dùng Express, TypeScript strict, Vitest và Firebase Admin SDK; cấu hình Emulator theo project `demo-lixilearn`.
- Các thay đổi và lệnh npm chỉ đặt trong `/server`.
- ML client gọi `/predict` theo hợp đồng đã triển khai trong `ml-service`, tối đa 200 mục/lô và timeout 3 giây; lỗi hoặc URL không đặt thì giữ thứ tự SRS với `probability: null`.
- Khi ML khả dụng, `/api/recommend` dùng xác suất chỉ để xếp hạng, ghi prediction bất đồng bộ; không thay đổi cấu trúc phản hồi cho mobile.
- Tạo câu hỏi grammar nguyên bản, dùng `lessonId` trong question theo xác nhận của chủ dự án; mọi câu được tạo có `reviewed: false`.

## Kiểm tra tích hợp ML (04/12/2026)
- Tạo user và 3 tiến độ qua Emulator Auth + `POST /api/review/submit`; đặt `dueAt` cũ trên Firestore Emulator bằng Admin SDK để đưa chúng vào danh sách due.
- `GET /api/recommend` trả 3 mục; xác suất khớp gọi trực tiếp `POST /predict` trong sai số `< 1e-9`, gồm mục có `deltaSeconds: null`. Xác nhận 3 prediction được ghi.
- Dừng ML service rồi gọi lại `GET /api/recommend`: vẫn trả HTTP 200 và cả 3 `probability` là `null` (SRS fallback).
- `npm test` với Auth/Firestore Emulator: 49 passed, 0 skipped; `npm run typecheck`: pass.

## Cách chạy và kiểm tra nhanh
- `npm --prefix server run dev`
- `npm --prefix server run typecheck`
- `npm --prefix server test`
- `npm --prefix server run emulator` (cần cài Java và Firebase CLI)
- Với Emulator đang chạy: đặt `RUN_FIRESTORE_INTEGRATION=true`, `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`, `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`, rồi chạy `npm test`.

## Bước tiếp theo đề xuất
1. Duyệt tay nội dung grammar có `reviewed: false`.
2. Tích hợp/merge nhánh server với các nhánh còn lại; kiểm tra lại cấu hình khi có Firebase project thật.
