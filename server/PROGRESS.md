# PROGRESS - server

Cập nhật lần cuối: 2026-12-04 bởi Copilot   Nhánh: feat/server   Commit mới nhất: f7c86ac

## Trạng thái
Xanh: `npm --prefix server run typecheck` và `npm --prefix server test -- src/services/srs.test.ts` đều pass.

## Đã xong
- [x] Bước 1: khởi tạo Express + TypeScript, env, cấu hình Firebase Emulator, `/health`, Vitest và README hướng dẫn chạy (commit của bước này).
- [x] Bước 2: Firebase Admin/Auth Emulator, Bearer token middleware và GET/PUT `/api/me` (đang commit).
- [x] Bước 3: SM-2 thuần, test trước khi viết service, quality 0–5, ease tối thiểu 1.3, reset và dueAt (đang commit).

## Đang làm (dở dang)
- Chưa có bước nào dở dang.

## Chưa làm
- [ ] Bước 4: review, attempts, progress và bookmark trong transaction.
- [ ] Bước 5: sinh/validate/seed nội dung và GET `/lessons`, `/questions`.
- [ ] Bước 6: `/chat` và `/recommend`.
- [ ] Bước 7: Firestore rules và kiểm thử Emulator/Supertest.

## Vướng mắc / cần chủ dự án quyết định
- Không có. HANDOFF ghi Node.js đang chờ xác nhận; yêu cầu tác vụ này chỉ định Express + TypeScript nên đang thực hiện theo yêu cầu đó.

## Quyết định kỹ thuật đã đưa ra
- Dùng Express, TypeScript strict, Vitest và Firebase Admin SDK; cấu hình Emulator theo project `demo-lixilearn`.
- Các thay đổi và lệnh npm chỉ đặt trong `/server`.

## Cách chạy và kiểm tra nhanh
- `npm --prefix server run dev`
- `npm --prefix server run typecheck`
- `npm --prefix server test`
- `npm --prefix server run emulator` (cần cài Java và Firebase CLI)

## Bước tiếp theo đề xuất
1. Thiết kế transaction duy nhất cho lượt review/attempt và cập nhật SRS.
2. Viết kiểm thử lượt đầu/lặp lại/sai và kiểm tra đúng snapshot "trước lượt".
