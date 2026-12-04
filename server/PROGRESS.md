# PROGRESS - server

Cập nhật lần cuối: 2026-12-04 bởi Copilot   Nhánh: feat/server   Commit mới nhất: f0da58f

## Trạng thái
Xanh: `npm --prefix server run typecheck`, `npm --prefix server test`, và 2 Firestore Emulator transaction tests đều pass.

## Đã xong
- [x] Bước 1: khởi tạo Express + TypeScript, env, cấu hình Firebase Emulator, `/health`, Vitest và README hướng dẫn chạy (commit của bước này).
- [x] Bước 2: Firebase Admin/Auth Emulator, Bearer token middleware và GET/PUT `/api/me` (commit `f7c86ac`).
- [x] Bước 3: SM-2 thuần, test trước khi viết service, quality 0–5, ease tối thiểu 1.3, reset và dueAt (commit `4a6bf48`).
- [x] Bước 4: review, attempts, progress và bookmark; attempt/progress ghi cùng transaction, trường lịch sử được tính trước khi ghi (commit `459f6a7`).
- [x] Bước 6: `/api/chat` proxy Gemini có rate limit, `/api/recommend` SRS fallback (đang commit).

## Đang làm (dở dang)
- Chưa có bước nào dở dang.

## Chưa làm
- [ ] Bước 5: sinh/validate/seed nội dung và GET `/lessons`, `/questions` (đang chờ xử lý vướng mắc bên dưới).
- [ ] Bước 7: Firestore rules và kiểm thử Emulator/Supertest.

## Vướng mắc / cần chủ dự án quyết định
- `mobile/data/tenses.ts` có 13 mục (gồm Near Future), trong khi AGENTS.md yêu cầu 12 thì; cần chủ dự án xác nhận có đưa Near Future vào hay không.
- Kho Oxford có definitions/examples được bảo hộ; chưa thể sinh và commit các đoạn đó vào nội dung server. Cần nguồn có quyền tái phân phối hoặc chuyển sang nội dung nguồn tự viết.

## Quyết định kỹ thuật đã đưa ra
- Dùng Express, TypeScript strict, Vitest và Firebase Admin SDK; cấu hình Emulator theo project `demo-lixilearn`.
- Các thay đổi và lệnh npm chỉ đặt trong `/server`.
- Chưa gọi ML service vì chưa có hợp đồng request/response `/predict`; giữ kết quả SRS với `probability: null`.

## Cách chạy và kiểm tra nhanh
- `npm --prefix server run dev`
- `npm --prefix server run typecheck`
- `npm --prefix server test`
- `npm --prefix server run emulator` (cần cài Java và Firebase CLI)
- Với Emulator đang chạy: đặt `RUN_FIRESTORE_INTEGRATION=true` và `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`, rồi chạy `npm test -- src/services/attempts.service.emulator.test.ts`.

## Bước tiếp theo đề xuất
1. Hoàn tất Firestore rules và Supertest/Auth/Firestore Emulator.
2. Chờ quyết định/nguồn nội dung phù hợp để hoàn tất bước 5.
